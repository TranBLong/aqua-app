import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from './firebase';
import { setupPushAfterLogin, clearPushTokenOnServer } from './notifications';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setLoading(false);
      // Mỗi lần có user (login / khôi phục session) → đăng ký push
      if (u) {
        setupPushAfterLogin().catch(() => {});
      }
    });
    return unsub;
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    // onAuthStateChanged sẽ gọi setupPushAfterLogin
    return cred.user;
  };

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, (email || '').trim());
  };

  const register = async (email, password, displayName) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName?.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    return cred.user;
  };

  const logout = async () => {
    // Xóa token trước khi signOut (còn session để gọi API)
    await clearPushTokenOnServer();
    await signOut(auth);
  };

  const changePassword = async (currentPassword, newPassword) => {
    const u = auth.currentUser;
    if (!u?.email) throw new Error('Chưa đăng nhập');
    const credential = EmailAuthProvider.credential(u.email, currentPassword);
    await reauthenticateWithCredential(u, credential);
    await updatePassword(u, newPassword);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, changePassword, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export function authErrorMessage(e) {
  switch (e.code) {
    case 'auth/invalid-email':
      return 'Email không hợp lệ';
    case 'auth/missing-password':
      return 'Bạn chưa nhập mật khẩu';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không đúng';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký';
    case 'auth/weak-password':
      return 'Mật khẩu mới quá yếu (tối thiểu 6 ký tự)';
    case 'auth/requires-recent-login':
      return 'Phiên đăng nhập đã cũ, hãy đăng xuất rồi đăng nhập lại rồi thử đổi mật khẩu';
    case 'auth/network-request-failed':
      return 'Lỗi mạng, kiểm tra kết nối';
    case 'auth/too-many-requests':
      return 'Thử quá nhiều lần, hãy đợi một lúc';
    default:
      return e.message || 'Có lỗi xảy ra';
  }
}