"use server";

import {
  deleteBrandAction as deleteBrand,
  deleteCategoryAction as deleteCategory,
  deleteInstallmentPhoneAction as deleteInstallmentPhone,
  deletePickupOfficeAction as deletePickupOffice,
  deleteProductAction as deleteProduct,
  deleteSubscriberAction as deleteSubscriber,
  initiatePayoutAction as initiatePayout,
  loginAction as login,
  logoutAction as logout,
  refreshPayoutStatusAction as refreshPayoutStatus,
  saveBrandAction as saveBrand,
  saveCategoryAction as saveCategory,
  saveHeroAction as saveHero,
  saveInstallmentPhoneAction as saveInstallmentPhone,
  savePickupOfficeAction as savePickupOffice,
  saveProductAction as saveProduct,
  saveSettingsAction as saveSettings,
  updateOrderStatusAction as updateOrderStatus,
  validatePayoutRecipientAction as validatePayoutRecipient,
} from "@backend/actions/admin";

export async function loginAction(formData: FormData) {
  return login(formData);
}

export async function logoutAction() {
  return logout();
}

export async function saveProductAction(formData: FormData) {
  return saveProduct(formData);
}

export async function deleteProductAction(formData: FormData) {
  return deleteProduct(formData);
}

export async function saveCategoryAction(formData: FormData) {
  return saveCategory(formData);
}

export async function deleteCategoryAction(formData: FormData) {
  return deleteCategory(formData);
}

export async function saveBrandAction(formData: FormData) {
  return saveBrand(formData);
}

export async function deleteBrandAction(formData: FormData) {
  return deleteBrand(formData);
}

export async function savePickupOfficeAction(formData: FormData) {
  return savePickupOffice(formData);
}

export async function deletePickupOfficeAction(formData: FormData) {
  return deletePickupOffice(formData);
}

export async function saveSettingsAction(formData: FormData) {
  return saveSettings(formData);
}

export async function saveHeroAction(formData: FormData) {
  return saveHero(formData);
}

export async function updateOrderStatusAction(formData: FormData) {
  return updateOrderStatus(formData);
}

export async function deleteSubscriberAction(formData: FormData) {
  return deleteSubscriber(formData);
}

export async function saveInstallmentPhoneAction(formData: FormData) {
  return saveInstallmentPhone(formData);
}

export async function deleteInstallmentPhoneAction(formData: FormData) {
  return deleteInstallmentPhone(formData);
}

export async function validatePayoutRecipientAction(input: {
  phone: string;
  amount: number;
  providerId: string;
  narration?: string;
}) {
  return validatePayoutRecipient(input);
}

export async function initiatePayoutAction(input: {
  phone: string;
  amount: number;
  providerId: string;
  registeredName: string;
  narration?: string;
}) {
  return initiatePayout(input);
}

export async function refreshPayoutStatusAction(input: { payoutId: string }) {
  return refreshPayoutStatus(input);
}
