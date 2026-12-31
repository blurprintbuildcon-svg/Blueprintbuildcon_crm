"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";

const THROTTLE_MS = 30000; // 30 seconds between watchPosition posts
const MIN_MOVE_METERS = 25;

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function LocationTracker({ sessionId }) {
  const [permissionState, setPermissionState] = useState("prompt"); // granted | prompt | denied | unsupported | insecure
  const [isSharing, setIsSharing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [latest, setLatest] = useState(null);
  const [busy, setBusy] = useState(false);

  const watchIdRef = useRef(null);
  const lastSentRef = useRef({ time: 0, lat: null, lng: null });

  const saveLocationToBackend = useCallback(
    async (position, captureType, sharingFlag) => {
      const { latitude, longitude, accuracy } = position.coords;
      const capturedAt = position.timestamp
        ? new Date(position.timestamp).toISOString()
        : new Date().toISOString();

      const res = await axios.post("/api/employees/location", {
        latitude,
        longitude,
        accuracy,
        capturedAt,
        captureType,
        isSharing: sharingFlag,
      });

      if (res.data?.success) {
        setLatest({
          latitude,
          longitude,
          accuracy,
          capturedAt,
          captureType,
        });
        lastSentRef.current = {
          time: Date.now(),
          lat: latitude,
          lng: longitude,
        };
      }
    },
    []
  );

  const stopWatching = useCallback(async (notifyBackend = true) => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsSharing(false);
    if (notifyBackend) {
      try {
        await axios.patch("/api/employees/location");
      } catch {
        // ignore if already logged out
      }
    }
  }, []);

  const handleGeoError = useCallback((err) => {
    if (err?.code === 1) {
      // PERMISSION_DENIED
      setPermissionState("denied");
      setIsSharing(false);
      setErrorMsg(
        "Location access was denied. Please enable location access in your browser settings (click the lock/site-info icon next to the URL bar → Location → Allow) and try again."
      );
    } else if (err?.code === 2) {
      setErrorMsg("Location unavailable right now. Please check GPS / network.");
    } else if (err?.code === 3) {
      setErrorMsg("Location request timed out. Please try again.");
    } else {
      setErrorMsg("Unable to access browser location.");
    }
  }, []);

  const captureOnce = useCallback(
    (captureType = "login") => {
      if (typeof window === "undefined") return;
      if (!window.isSecureContext && window.location.hostname !== "localhost") {
        setPermissionState("insecure");
        setErrorMsg("Location sharing requires HTTPS (or localhost in development).");
        return;
      }
      if (!navigator.geolocation) {
        setPermissionState("unsupported");
        setErrorMsg("Geolocation is not supported by this browser.");
        return;
      }

      setBusy(true);
      setErrorMsg("");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          setPermissionState("granted");
          try {
            await saveLocationToBackend(pos, captureType, false);
            setStatusMsg("Location captured and saved.");
          } catch (err) {
            setErrorMsg(err.response?.data?.error || "Failed to save location.");
          } finally {
            setBusy(false);
          }
        },
        (err) => {
          setBusy(false);
          handleGeoError(err);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    },
    [handleGeoError, saveLocationToBackend]
  );

  const startSharing = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!window.isSecureContext && window.location.hostname !== "localhost") {
      setPermissionState("insecure");
      setErrorMsg("Location sharing requires HTTPS.");
      return;
    }
    if (!navigator.geolocation) {
      setPermissionState("unsupported");
      setErrorMsg("Geolocation is not supported by this browser.");
      return;
    }
    if (watchIdRef.current !== null) return;

    setErrorMsg("");
    setStatusMsg("Starting live location sharing...");

    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        setPermissionState("granted");
        setIsSharing(true);

        const now = Date.now();
        const prev = lastSentRef.current;
        const elapsed = now - prev.time;
        const moved =
          prev.lat !== null && prev.lng !== null
            ? haversineMeters(prev.lat, prev.lng, pos.coords.latitude, pos.coords.longitude)
            : Infinity;

        // Always update local display; throttle backend writes
        setLatest({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          capturedAt: new Date(pos.timestamp || now).toISOString(),
          captureType: "watch",
        });

        if (elapsed >= THROTTLE_MS || moved >= MIN_MOVE_METERS) {
          try {
            await saveLocationToBackend(pos, "watch", true);
            setStatusMsg("Live location sharing is active.");
          } catch (err) {
            setErrorMsg(err.response?.data?.error || "Failed to update live location.");
          }
        }
      },
      (err) => {
        handleGeoError(err);
        stopWatching(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    watchIdRef.current = id;
  }, [handleGeoError, saveLocationToBackend, stopWatching]);

  // Expose stop hook for logout in Sidebar.jsx
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__stopEmployeeLocationWatch = () => stopWatching(true);
    }
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (typeof window !== "undefined") {
        delete window.__stopEmployeeLocationWatch;
      }
    };
  }, [stopWatching]);

  // Initial load: check saved latest location, permission state, and trigger once per login session
  useEffect(() => {
    axios
      .get("/api/employees/location")
      .then((res) => {
        if (res.data?.latest) setLatest(res.data.latest);
      })
      .catch(() => {});

    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          setPermissionState(status.state);
          status.onchange = () => {
            setPermissionState(status.state);
            if (status.state === "denied") {
              stopWatching(true);
              setErrorMsg(
                "Location permission was revoked in browser settings."
              );
            } else if (status.state === "granted") {
              setErrorMsg("");
            }
          };
        })
        .catch(() => {});
    }

    const sessionKey = `lm-loc-prompted-${sessionId || "default"}`;
    if (typeof window !== "undefined" && !window.sessionStorage.getItem(sessionKey)) {
      window.sessionStorage.setItem(sessionKey, "1");
      captureOnce("login");
    }
  }, [sessionId, captureOnce, stopWatching]);

  const badge =
    isSharing
      ? { label: "Sharing Live", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" }
      : permissionState === "granted"
      ? { label: "Permission Granted", cls: "bg-sky-500/20 text-sky-300 border-sky-500/40" }
      : permissionState === "denied"
      ? { label: "Permission Denied", cls: "bg-red-500/20 text-red-400 border-red-500/40" }
      : permissionState === "insecure" || permissionState === "unsupported"
      ? { label: "Unavailable", cls: "bg-gray-700 text-gray-300 border-gray-600" }
      : { label: "Not Sharing", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" };

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-white">
              Location Sharing
            </h2>
            <span className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${badge.cls}`}>
              {isSharing ? "● " : ""}
              {badge.label}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Location is only collected with your explicit browser permission and stops automatically on logout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSharing ? (
            <button
              type="button"
              onClick={startSharing}
              disabled={busy}
              className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white transition"
            >
              Start Sharing
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                stopWatching(true);
                setStatusMsg("Location sharing stopped.");
              }}
              className="cursor-pointer px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition"
            >
              Stop Sharing
            </button>
          )}
          <button
            type="button"
            onClick={() => captureOnce("manual")}
            disabled={busy}
            className="cursor-pointer px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 disabled:opacity-50 text-xs font-medium text-gray-200 transition"
          >
            {busy ? "Capturing..." : "Update Once"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-red-950/60 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {!errorMsg && statusMsg && (
        <div className="rounded-lg bg-emerald-950/40 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#0b1220] border border-gray-800 rounded-lg p-3.5">
          <div>
            <p className="text-gray-500">Latitude</p>
            <p className="font-mono text-white font-semibold mt-0.5">
              {Number(latest.latitude).toFixed(6)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Longitude</p>
            <p className="font-mono text-white font-semibold mt-0.5">
              {Number(latest.longitude).toFixed(6)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">GPS Accuracy</p>
            <p className="font-mono text-sky-300 font-semibold mt-0.5">
              ±{Math.round(Number(latest.accuracy || 0))} m
            </p>
          </div>
          <div>
            <p className="text-gray-500">Last Updated</p>
            <p className="text-gray-200 mt-0.5">
              {new Date(latest.capturedAt).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
