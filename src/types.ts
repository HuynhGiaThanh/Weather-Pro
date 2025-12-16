export type TemperatureUnit = 'C' | 'F';

export interface NotificationConfig {
  enabled: boolean;
  alertRain: boolean;
  alertWind: boolean;
  alertTemp: boolean;
}

export interface Notification {
  id: string;
  city: string;
  message: string;
  timestamp: number;
  read: boolean;
  type: 'rain' | 'wind' | 'temp' | 'general';
}

export interface User {
  _id?: string;
  username: string;
  token?: string;
  favorites: string[];
  notificationConfig: NotificationConfig;
  notifications: Notification[];
  passwordHash?: string;
}

export interface WeatherData {
  city: string;
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  icon: string;
  description: string;
  feelsLike: number;
  uvIndex: number;
  visibility: number;
  sunrise: string;
  sunset: string;
  aqi: number;
  pm2_5: number;
  pm10: number;
}

export interface ForecastData {
  day: string;
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface HourlyData {
  time: string;
  temp: number;
}