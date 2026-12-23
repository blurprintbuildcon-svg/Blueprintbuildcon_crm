"use client";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { LEAD_FIELDS } from "@/app/lib/leadFields";

export default function DataEditModal({ lead, isOpen, onClose, onSave }) {
  const { register, handleSubmit, reset } = useForm({
    defaultValues: lead || {},
  });

  useEffect(() => {
    if (lead) {
      reset(lead);
    }
  }, [lead, reset]);

  const handleSave = (data) => {
    onSave({ ...lead, ...data });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-lg p-6 w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-semibold text-emerald-400 mb-4">
          Edit Lead
        </h2>

        <form
          onSubmit={handleSubmit(handleSave)}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {LEAD_FIELDS.map((field) => (
            <div
              key={field.key}
              className={field.fullWidth ? "md:col-span-2 lg:col-span-3" : ""}
            >
              <label className="text-gray-300 text-sm block mb-1">
                {field.label}
                {field.required && (
                  <span className="text-red-400 ml-1">*</span>
                )}
              </label>

              {field.type === "select" ? (
                <select
                  {...register(field.key, { required: field.required })}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Select --</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea
                  rows={3}
                  {...register(field.key, { required: field.required })}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              ) : (
                <input
                  type={field.type}
                  {...register(field.key, { required: field.required })}
                  className="w-full px-3 py-2 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              )}
            </div>
          ))}

          <div className="md:col-span-2 lg:col-span-3 flex justify-end gap-3 mt-4 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
