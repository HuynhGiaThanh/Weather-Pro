import { User, AuthResponse } from '../types';
import { mockDb } from './mockDb';

// Simulate bcrypt hashing (simple for demo)
const hashPassword = (password: string) => btoa(password);

// Helper to create a robust ID
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'user_' + Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const DEFAULT_NOTIFICATION_CONFIG = {
  enabled: true,
  alertRain: true,
  alertWind: true,
  alertTemp: true
};

export const authService = {
  register: async (username: string, password: string): Promise<AuthResponse> => {
    await new Promise(resolve => setTimeout(resolve, 800)); // Network delay
    
    const users = mockDb.getUsers();
    if (users.find((u: any) => u.username === username)) {
      throw new Error('Tên đăng nhập đã tồn tại');
    }

    const newUser = {
      _id: generateId(),
      username,
      passwordHash: hashPassword(password),
      favorites: [],
      notificationConfig: DEFAULT_NOTIFICATION_CONFIG,
      notifications: []
    };

    users.push(newUser);
    mockDb.saveUsers(users);

    const userToReturn: User = {
      _id: newUser._id,
      username: newUser.username,
      favorites: newUser.favorites,
      notificationConfig: newUser.notificationConfig,
      notifications: newUser.notifications
    };

    const token = 'mock_jwt_token_' + Date.now();
    mockDb.saveCurrentUser(userToReturn);

    return { user: userToReturn, token };
  },

  login: async (username: string, password: string): Promise<AuthResponse> => {
    await new Promise(resolve => setTimeout(resolve, 800));

    const users = mockDb.getUsers();
    const foundUser = users.find((u: any) => u.username === username && u.passwordHash === hashPassword(password));

    if (!foundUser) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    // Migration for existing users without notification config
    if (!foundUser.notificationConfig) {
      foundUser.notificationConfig = DEFAULT_NOTIFICATION_CONFIG;
      foundUser.notifications = [];
      mockDb.updateUserInDb(foundUser);
    }

    const userToReturn: User = {
      _id: foundUser._id,
      username: foundUser.username,
      favorites: foundUser.favorites,
      notificationConfig: foundUser.notificationConfig,
      notifications: foundUser.notifications || []
    };

    const token = 'mock_jwt_token_' + Date.now();
    mockDb.saveCurrentUser(userToReturn);

    return { user: userToReturn, token };
  },

  logout: () => {
    mockDb.saveCurrentUser(null);
  },

  getCurrentUser: (): User | null => {
    return mockDb.getCurrentUser();
  },
  
  isAuthenticated: (): boolean => {
    return !!mockDb.getCurrentUser();
  }
};