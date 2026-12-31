import { Router } from 'express';
import {
  register,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  verifyEmail,
  confirmGuardianConsent,
  resendVerification,
  onboarding,
  changePassword,
  requestEmailChange,
  confirmEmailChange,
  getAvatarUploadUrl,
  updateAvatar,
  updateName,
} from '../controllers/auth.controller';
import { accountEmailLimiter, credentialLimiter } from '../middlewares/rateLimit.middleware';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// /api/auth/register
router.post('/register', accountEmailLimiter, register);

// /api/auth/login
router.post('/login', credentialLimiter, login);

// /api/auth/logout
router.post('/logout', logout);

// /api/auth/me
router.get('/me', requireAuth, me);

// /api/auth/forgot-password
router.post('/forgot-password', accountEmailLimiter, forgotPassword);

// /api/auth/reset-password
router.post('/reset-password', credentialLimiter, resetPassword);

// /api/auth/verify-email
router.post('/verify-email', credentialLimiter, verifyEmail);

// /api/auth/guardian-consent — one-click confirmation from the guardian's email
router.post('/guardian-consent', credentialLimiter, confirmGuardianConsent);

// /api/auth/resend-verification
router.post('/resend-verification', accountEmailLimiter, resendVerification);

// /api/auth/onboarding
router.post('/onboarding', requireAuth, onboarding);

// /api/auth/change-password — authenticated; credentialLimiter also caps password guessing here
router.post('/change-password', credentialLimiter, requireAuth, changePassword);

// @route   POST /api/auth/update-email
// @desc    Request a change of the account's email address
// @access  Private
router.post('/update-email', credentialLimiter, requireAuth, requestEmailChange);

// @route   POST /api/auth/confirm-email-change
// @desc    Apply a requested email change from the link sent to the new address
// @access  Public (the token is the proof; the link is often opened elsewhere)
router.post('/confirm-email-change', credentialLimiter, confirmEmailChange);

// @route   GET /api/auth/avatar-upload-url
// @desc    Short-lived URL for uploading a profile photo straight to storage
// @access  Private
router.get('/avatar-upload-url', requireAuth, getAvatarUploadUrl);

// @route   POST /api/auth/avatar
// @desc    Point the account at an uploaded profile photo
// @access  Private
router.post('/avatar', requireAuth, updateAvatar);

// @route   POST /api/auth/name
// @desc    Change the account's display name
// @access  Private
router.post('/name', requireAuth, updateName);

export default router;
