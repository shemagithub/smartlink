"use server";

import {
  deleteCustomerAddressAction as deleteAddress,
  forgotPasswordAction as forgotPassword,
  getAccountSnapshot as loadAccountSnapshot,
  loginCustomerAction as loginCustomer,
  logoutCustomerAction as logoutCustomer,
  registerCustomerAction as registerCustomer,
  resendVerificationAction as resendVerification,
  resetPasswordAction as resetPassword,
  saveCustomerAddressAction as saveAddress,
  updateCustomerProfileAction as updateProfile,
  verifyEmailAction as verifyEmail,
} from "@backend/actions/customer";

export async function registerCustomerAction(
  prev: { error?: string } | null,
  formData: FormData,
) {
  return registerCustomer(prev, formData);
}

export async function loginCustomerAction(
  prev: { error?: string } | null,
  formData: FormData,
) {
  return loginCustomer(prev, formData);
}

export async function logoutCustomerAction() {
  return logoutCustomer();
}

export async function verifyEmailAction(
  prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  return verifyEmail(prev, formData);
}

export async function resendVerificationAction(
  prev: { error?: string; ok?: boolean; message?: string } | null,
  formData: FormData,
) {
  return resendVerification(prev, formData);
}

export async function forgotPasswordAction(
  prev: { error?: string; ok?: boolean; message?: string } | null,
  formData: FormData,
) {
  return forgotPassword(prev, formData);
}

export async function resetPasswordAction(
  prev: { error?: string } | null,
  formData: FormData,
) {
  return resetPassword(prev, formData);
}

export async function updateCustomerProfileAction(
  prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  return updateProfile(prev, formData);
}

export async function saveCustomerAddressAction(
  prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  return saveAddress(prev, formData);
}

export async function deleteCustomerAddressAction(formData: FormData) {
  return deleteAddress(formData);
}

export async function getAccountSnapshot() {
  return loadAccountSnapshot();
}
