import React, { useContext, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";

import { AuthContext } from "../context/AuthContext";
import { Colors } from "../theme/colors";
import FitnessProfileForm from "../components/FitnessProfileForm";

export default function ProfileScreen() {
  const { user, logout, updateUser, deleteAccount } = useContext(AuthContext);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const save = async (updates) => {
    await updateUser(updates);

    Alert.alert(
      "Profile saved",
      "Your details and calorie target have been updated.",
    );
  };

  const openDeleteModal = () => {
    setPassword("");
    setDeleteError("");
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    if (deleting) return;

    setPassword("");
    setDeleteError("");
    setDeleteModalVisible(false);
  };

  const handleDeleteAccount = async () => {
    if (deleting) return;

    if (!password) {
      setDeleteError("Please enter your password.");
      return;
    }

    try {
      setDeleting(true);
      setDeleteError("");

      await deleteAccount(password);

      setPassword("");
      setDeleteModalVisible(false);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
  <SafeAreaView
    style={styles.safeArea}
    edges={["top", "left", "right"]}
  >
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <Text style={styles.title}>Profile</Text>

      <Text style={styles.email}>{user?.email}</Text>

      <FitnessProfileForm
        user={user}
        onSave={save}
        submitLabel="Save profile"
        showName
      />

      <TouchableOpacity onPress={logout} style={styles.logout}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>

      {/* Delete account section */}
      <View style={styles.deleteSection}>
        <TouchableOpacity onPress={openDeleteModal} style={styles.deleteButton}>
          <Text style={styles.deleteButtonText}>Delete Account</Text>
        </TouchableOpacity>
      </View>

      {/* Account deletion confirmation */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete your account?</Text>

            <Text style={styles.modalDescription}>
              Your profile, workout history, meal history and fitness progress
              will be permanently deleted.
            </Text>

            <Text style={styles.warning}>This action cannot be undone.</Text>

            <Text style={styles.passwordLabel}>Confirm your password</Text>

            <TextInput
              style={styles.passwordInput}
              placeholder="Enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              value={password}
              onChangeText={setPassword}
              editable={!deleting}
            />

            {!!deleteError && <Text style={styles.error}>{deleteError}</Text>}

            <TouchableOpacity
              style={[
                styles.confirmDeleteButton,
                (!password || deleting) && styles.disabled,
              ]}
              disabled={!password || deleting}
              onPress={handleDeleteAccount}
            >
              {deleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmDeleteText}>
                  Permanently delete account
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeDeleteModal}
              disabled={deleting}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
        </ScrollView>
  </SafeAreaView>
);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAFAF7",
  },

  container: {
    flex: 1,
    backgroundColor: "#FAFAF7",
  },

  content: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: 48,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    color: Colors.textPrimary,
  },

  email: {
    color: Colors.textSecondary,
    marginTop: 5,
    marginBottom: 15,
  },

  logout: {
    padding: 14,
    marginTop: 12,
  },

  logoutText: {
    textAlign: "center",
    color: "#B33",
    fontWeight: "700",
  },

  deleteSection: {
    marginTop: 10,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#DDD",
  },

  deleteButton: {
    borderWidth: 1,
    borderColor: "#B33",
    borderRadius: 12,
    padding: 14,
  },

  deleteButtonText: {
    color: "#B33",
    textAlign: "center",
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: Colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 22,
    gap: 14,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#B33",
  },

  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textPrimary,
  },

  warning: {
    color: "#B33",
    fontWeight: "700",
  },

  passwordLabel: {
    fontWeight: "600",
    color: Colors.textPrimary,
  },

  passwordInput: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    fontSize: 16,
    color: Colors.textPrimary,
  },

  confirmDeleteButton: {
    backgroundColor: "#B33",
    borderRadius: 12,
    padding: 14,
  },

  confirmDeleteText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "700",
  },

  cancelButton: {
    padding: 10,
  },

  cancelText: {
    color: Colors.textSecondary,
    textAlign: "center",
    fontWeight: "600",
  },

  error: {
    color: "#B33",
    fontSize: 14,
  },

  disabled: {
    opacity: 0.5,
  },
});
