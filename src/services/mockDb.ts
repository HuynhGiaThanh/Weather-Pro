import { User } from '../types';

/**
 * This service simulates the Backend + Database layer (Node.js + MongoDB).
 * In a real app, these would be REST API calls using fetch/axios.
 */

const STORAGE_KEY_USERS = 'weather_app_users';
const STORAGE_KEY_CURRENT_USER = 'weather_app_current_user';

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const mockDb = {
  getUsers: (): User[] & { passwordHash?: string }[] => {
    const usersStr = localStorage.getItem(STORAGE_KEY_USERS);
    return usersStr ? JSON.parse(usersStr) : [];
  },

  saveUsers: (users: any[]) => {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  },

  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    return userStr ? JSON.parse(userStr) : null;
  },

  saveCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
    }
  },
  
  // Helper to update specific user in DB
  updateUserInDb: (updatedUser: User) => {
    const users = mockDb.getUsers();
    const index = users.findIndex((u: User) => u._id === updatedUser._id);
    if (index !== -1) {
      // Preserve password hash which isn't in the User type for frontend
      const oldRecord = users[index];
      users[index] = { ...oldRecord, ...updatedUser };
      mockDb.saveUsers(users);
      
      // If updating current logged in user
      const currentUser = mockDb.getCurrentUser();
      if (currentUser && currentUser._id === updatedUser._id) {
        mockDb.saveCurrentUser(updatedUser);
      }
    }
  }
};