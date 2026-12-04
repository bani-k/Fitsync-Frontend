import React, { createContext, useEffect, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../services/api";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem("kinetiq_token");
        const cachedUser = await AsyncStorage.getItem("kinetiq_user");

        if (token && cachedUser) {
          setUser(JSON.parse(cachedUser));
        }

        if (token) {
          try {
            const result = await api.me();

            setUser(result.user);

            await AsyncStorage.setItem(
              "kinetiq_user",
              JSON.stringify(result.user),
            );
          } catch (error) {
            if (
              /Authentication required|Invalid or expired token|Account not found/i.test(
                error.message,
              )
            ) {
              await AsyncStorage.multiRemove(["kinetiq_token", "kinetiq_user"]);

              setUser(null);
            }
          }
        }
      } catch (error) {
        console.warn("Could not restore session:", error.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveSession = async (result) => {
    if (!result.token || !result.user) {
      throw new Error("Invalid authentication response.");
    }

    await AsyncStorage.multiSet([
      ["kinetiq_token", result.token],
      ["kinetiq_user", JSON.stringify(result.user)],
    ]);

    setUser(result.user);

    return result;
  };

  const login = async (credentials) => {
    const result = await api.login(credentials);

    if (result.verificationRequired) {
      return result;
    }

    return saveSession(result);
  };

  const register = async (credentials) => {
    return api.register(credentials);
  };

  const verifyEmail = async (credentials) => {
    const result = await api.verifyEmail(credentials);

    return saveSession(result);
  };

  const resendOtp = async (credentials) => {
    return api.resendOtp(credentials);
  };

  const forgotPassword = async (credentials) => {
    return api.forgotPassword(credentials);
  };

  const resetPassword = async (credentials) => {
    return api.resetPassword(credentials);
  };

  const updateUser = async (updates) => {
    const result = await api.updateProfile(updates);

    setUser(result.user);

    await AsyncStorage.setItem("kinetiq_user", JSON.stringify(result.user));

    return result.user;
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(["kinetiq_token", "kinetiq_user"]);

    setUser(null);
  };
  const deleteAccount = async (password) => {
  const result = await api.deleteAccount({
    password,
  });

  await logout();

  return result;
};
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        verifyEmail,
        resendOtp,
        forgotPassword,
        resetPassword,
        logout,
        updateUser,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
