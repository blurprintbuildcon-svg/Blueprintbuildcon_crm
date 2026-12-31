"use client";
import React, { useState } from "react";
import { MdEmail } from "react-icons/md";
import { RiLockPasswordFill } from "react-icons/ri";
import { IoEyeSharp } from "react-icons/io5";
import { FaRegEyeSlash } from "react-icons/fa6";
import { useForm, useFormState } from "react-hook-form";
import axios from "axios";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { register, reset, control, handleSubmit } = useForm();
  const [serverError, setServerError] = useState("");
  const { isSubmitting } = useFormState({ control });
  const handleSubmitForm = async (data) => {
    try {
      const res = await axios.post("/api/login", data);
      if (res.data.success === true) {
        console.log(res.data);
        window.location.href = "/data";
      } else {
        setServerError(res.data.error || "Login failed");
        setTimeout(() => setServerError(""), 3000);
      }
      reset();
    } catch (error) {
      const message =
        error?.response?.data?.error ||
        error?.message ||
        "Something went wrong.";
      setServerError(message);
      setTimeout(() => setServerError(""), 3000);
    }
  };
  return (
    <section className="bg-gray-200 h-[100vh] flex flex-col justify-center items-center">
      <h4 className="absolute top-10  text-4xl text-center font-bold mt-10 font-serif">
        Welcome to, Blueprint Buildcon
      </h4>
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="flex flex-col mx-auto my-auto bg-white w-[500px] rounded-lg shadow-md p-8 gap-4"
      >
        <h4 className="text-4xl text-blue-500 font-bold font-serif text-center">
          Login
        </h4>
        {serverError && <p className="text-red-600 my-1">{serverError}</p>}
        <div className="relative">
          <MdEmail
            size={20}
            className="absolute text-gray-500 left-3 top-1/2 transform -translate-y-1/2 "
          />
          <input
            type="email"
            {...register("email")}
            id=""
            className="border w-full rounded-xl px-10 py-3 text-lg"
            placeholder="Email"
          />
        </div>
        <div className="relative">
          <RiLockPasswordFill
            size={20}
            className="absolute text-gray-500 left-3 top-1/2 transform -translate-y-1/2"
          />
          <input
            type={showPassword ? "text" : "password"}
            {...register("password")}
            id=""
            className="border w-full rounded-xl px-10 py-3 text-lg"
            placeholder="Password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute text-gray-500 right-3 top-1/2 transform -translate-y-1/2"
          >
            {!showPassword ? (
              <IoEyeSharp size={25} />
            ) : (
              <FaRegEyeSlash size={25} />
            )}
          </button>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="py-2 bg-blue-600 text-white rounded-xl cursor-pointer"
        >
          {!isSubmitting ? "Login" : "Submitting..."}
        </button>
        <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-sm text-gray-600">
          <span>Are you an employee?</span>
          <a
            href="/employee-login"
            className="text-blue-600 font-semibold hover:underline"
          >
            Employee Login →
          </a>
        </div>
      </form>
    </section>
  );
}
