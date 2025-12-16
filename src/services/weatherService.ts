import { WeatherData, ForecastData, User, Notification, TemperatureUnit, HourlyData } from '../types';
import { mockDb } from './mockDb';

// Mock data generator since we don't have a persistent OpenWeatherMap key in this environment
const generateMockWeather = (city: string): WeatherData => {
  const conditions = ['Nắng', 'Mây rải rác', 'Mưa rào', 'Có giông', 'Sương mù'];
  const condition = conditions[Math.floor(Math.random() * conditions.length)];
  const temp = Math.floor(Math.random() * (35 - 15) + 15);
  
  return {
    city: city.charAt(0).toUpperCase() + city.slice(1),
    temp: temp,
    condition: condition,
    humidity: Math.floor(Math.random() * 50 + 40),
    windSpeed: Math.floor(Math.random() * 20 + 5),
    icon: condition === 'Nắng' ? 'Sun' : condition === 'Mưa rào' ? 'CloudRain' : 'Cloud',
    description: `Thời tiết hôm nay tại ${city} khá ${condition.toLowerCase()}.`,
    feelsLike: temp + Math.floor(Math.random() * 5 - 2),
    uvIndex: Math.floor(Math.random() * 11),
    visibility: Math.floor(Math.random() * 10 + 5),
    sunrise: '05:45',
    sunset: '18:15',
    aqi: Math.floor(Math.random() * 150),
    pm2_5: Math.floor(Math.random() * 100),
    pm10: Math.floor(Math.random() * 120),
  };
};

const generateMockForecast = (): ForecastData[] => {
  const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
  return days.map(day => ({
    day,
    temp: Math.floor(Math.random() * (35 - 20) + 20),
    condition: Math.random() > 0.5 ? 'Nắng' : 'Mưa',
    humidity: Math.floor(Math.random() * (90 - 40) + 40),
    windSpeed: Math.floor(Math.random() * (30 - 5) + 5)
  }));
};

// Helper để tạo ID an toàn (fallback nếu crypto.randomUUID không hỗ trợ)
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// --- Open-Meteo Helpers ---
const getCoordinates = async (city: string) => {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=vi&format=json`);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      return { lat: data.results[0].latitude, lon: data.results[0].longitude, name: data.results[0].name };
    }
  } catch (e) {
    console.error("Error geocoding:", e);
  }
  return null;
};

const getWmoCondition = (code: number) => {
  // WMO Weather interpretation codes (WW)
  if (code === 0) return { condition: 'Nắng', icon: 'Sun', description: 'Trời quang đãng, nắng đẹp.' };
  if (code >= 1 && code <= 3) return { condition: 'Có mây', icon: 'Cloud', description: 'Trời có mây.' };
  if (code >= 45 && code <= 48) return { condition: 'Sương mù', icon: 'Cloud', description: 'Tầm nhìn hạn chế.' };
  if (code >= 51 && code <= 67) return { condition: 'Mưa', icon: 'CloudRain', description: 'Có mưa.' };
  if (code >= 71 && code <= 77) return { condition: 'Tuyết', icon: 'Cloud', description: 'Có tuyết rơi.' };
  if (code >= 80 && code <= 82) return { condition: 'Mưa rào', icon: 'CloudRain', description: 'Mưa rào từng đợt.' };
  if (code >= 85 && code <= 86) return { condition: 'Tuyết rơi', icon: 'Cloud', description: 'Tuyết rơi từng đợt.' };
  if (code >= 95 && code <= 99) return { condition: 'Giông', icon: 'CloudRain', description: 'Cẩn thận giông bão.' };
  
  return { condition: 'Nhiều mây', icon: 'Cloud', description: 'Thời tiết nhiều mây.' };
};

export const weatherService = {
  getWeather: async (city: string, unit: TemperatureUnit = 'C'): Promise<WeatherData> => {
    const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';

    try {
      const coords = await getCoordinates(city);
      if (coords) {
        const { lat, lon, name } = coords;
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&daily=sunrise,sunset,uv_index_max&timezone=auto&temperature_unit=${tempUnit}&hourly=pm10,pm2_5,us_aqi&forecast_days=1`
        );
        const data = await res.json();
        
        if (data.current && data.daily && data.hourly) {
          const current = data.current;
          const daily = data.daily;
          const hourly = data.hourly;
          const weatherInfo = getWmoCondition(current.weather_code);

          // Find the current hour's air quality data
          const now = new Date();
          const currentHourIndex = hourly.time.findIndex((t: string) => new Date(t) >= now);
          
          const aqi = currentHourIndex > -1 ? hourly.us_aqi[currentHourIndex] : 0;
          const pm2_5 = currentHourIndex > -1 ? hourly.pm2_5[currentHourIndex] : 0;
          const pm10 = currentHourIndex > -1 ? hourly.pm10[currentHourIndex] : 0;
          
          return {
            city: name,
            temp: Math.round(current.temperature_2m),
            condition: weatherInfo.condition,
            humidity: current.relative_humidity_2m,
            windSpeed: Math.round(current.wind_speed_10m),
            icon: weatherInfo.icon,
            description: weatherInfo.description,
            feelsLike: Math.round(current.apparent_temperature),
            uvIndex: Math.round(daily.uv_index_max[0] || 0),
            visibility: 10, // Open-Meteo free doesn't always provide visibility in current
            sunrise: new Date(daily.sunrise[0]).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}),
            sunset: new Date(daily.sunset[0]).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}),
            aqi: Math.round(aqi),
            pm2_5: Math.round(pm2_5),
            pm10: Math.round(pm10),
          };
        }
      }
    } catch (e) {
      console.error("Lỗi gọi API Open-Meteo:", e);
    }
    return generateMockWeather(city);
  },

  getForecast: async (city: string, unit: TemperatureUnit = 'C'): Promise<ForecastData[]> => {
    const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';

    try {
      const coords = await getCoordinates(city);
      if (coords) {
        const { lat, lon } = coords;
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,wind_speed_10m_max,time&hourly=relative_humidity_2m&timezone=auto&temperature_unit=${tempUnit}`
        );
        const data = await res.json();
        if (data.daily && data.daily.time) {
           return data.daily.time.slice(0, 5).map((time: string, index: number) => {
             const code = data.daily.weather_code[index];
             const weatherInfo = getWmoCondition(code);
             // Lấy độ ẩm lúc 12:00 trưa (index * 24 + 12) làm đại diện trong ngày
             const hourlyIndex = index * 24 + 12;
             const humidity = data.hourly?.relative_humidity_2m?.[hourlyIndex] || 60;

             return {
               day: new Date(time).toLocaleDateString('vi-VN', { weekday: 'long' }),
               temp: Math.round(data.daily.temperature_2m_max[index]),
               condition: weatherInfo.condition,
               windSpeed: Math.round(data.daily.wind_speed_10m_max[index]),
               humidity: Math.round(humidity)
             };
           });
        }
      }
    } catch (e) {
       console.error("Lỗi gọi API Forecast:", e);
    }
    return generateMockForecast();
  },

  getHourlyForecast: async (city: string, unit: TemperatureUnit = 'C'): Promise<HourlyData[]> => {
    const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';
    try {
      const coords = await getCoordinates(city);
      if (coords) {
        const { lat, lon } = coords;
        // Get data for the next 24 hours, fetching 2 days to be safe
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m&timezone=auto&forecast_days=2&temperature_unit=${tempUnit}`
        );
        const data = await res.json();
        if (data.hourly && data.hourly.time && data.hourly.temperature_2m) {
          const now = new Date();
          // Find the index of the current hour or the next one
          const currentHourIndex = data.hourly.time.findIndex((t: string) => new Date(t) >= now);
          if (currentHourIndex === -1) return []; // Should not happen

          // Get the next 24 hours from the current hour
          const next24HoursData = data.hourly.time.slice(currentHourIndex, currentHourIndex + 24).map((time: string, index: number) => {
            const actualIndex = currentHourIndex + index;
            return {
              time: new Date(time).toLocaleTimeString('vi-VN', { hour: '2-digit' }), // Only show hour e.g. "14h"
              temp: Math.round(data.hourly.temperature_2m[actualIndex]),
            };
          });
          return next24HoursData;
        }
      }
    } catch (e) {
      console.error("Lỗi gọi API Hourly Forecast:", e);
    }
    // Mock data for hourly forecast
    return Array.from({ length: 24 }, (_, i) => ({ time: `${(new Date().getHours() + i) % 24}h`, temp: Math.floor(Math.random() * 5 + 25) }));
  },

  getCityFromCoordinates: async (lat: number, lon: number): Promise<string> => {
    try {
      // Sử dụng BigDataCloud API miễn phí cho reverse geocoding
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`);
      const data = await res.json();
      return data.city || data.locality || data.principalSubdivision || "Vị trí hiện tại";
    } catch (e) {
      console.error("Lỗi reverse geocoding:", e);
    }
    return "Hồ Chí Minh";
  },

  getCitySuggestions: async (query: string): Promise<string[]> => {
    if (!query.trim()) return [];
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=vi&format=json`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        const cityNames = new Set<string>();
        data.results.forEach((item: any) => {
          // Format as "City, Country" to distinguish between same-named cities
          const displayName = (item.country && item.name) ? `${item.name}, ${item.country}` : item.name;
          if(displayName) cityNames.add(displayName);
        });
        return Array.from(cityNames);
      }
      return [];
    } catch (e) {
      console.error("Error fetching city suggestions:", e);
      return [];
    }
  },

  addFavorite: async (user: User, city: string): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 400)); // Simulate DB write
    
    // Check if already exists
    if (user.favorites.includes(city)) return user;

    const updatedUser = {
      ...user,
      favorites: [...user.favorites, city]
    };
    
    mockDb.updateUserInDb(updatedUser);
    return updatedUser;
  },

  removeFavorite: async (user: User, city: string): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const updatedUser = {
      ...user,
      favorites: user.favorites.filter(c => c !== city)
    };
    
    mockDb.updateUserInDb(updatedUser);
    return updatedUser;
  },

  checkAlerts: async (user: User): Promise<Notification[]> => {
    // If notifications disabled or no favorites, return empty
    if (!user.favorites?.length || !user.notificationConfig?.enabled) return [];

    const { alertRain, alertWind, alertTemp } = user.notificationConfig;
    if (!alertRain && !alertWind && !alertTemp) return [];

    const alerts: Notification[] = [];
    
    // Fetch real weather for all favorites
    const promises = user.favorites.map(city => weatherService.getWeather(city));
    const results = await Promise.all(promises);

    results.forEach(data => {
      // Avoid spamming: Check if we already have a similar unread notification for this city
      const hasRecent = user.notifications.some(n => 
        n.city === data.city && 
        !n.read && 
        (Date.now() - n.timestamp < 1000 * 60 * 60) // 1 hour cooldown for duplicates
      );
      
      if (hasRecent) return;

      if (alertRain && (data.condition.includes('Mưa') || data.condition.includes('giông'))) {
        alerts.push({
          id: generateId(),
          city: data.city,
          message: `Dự báo có ${data.condition.toLowerCase()} tại ${data.city}.`,
          timestamp: Date.now(),
          read: false,
          type: 'rain'
        });
      }

      if (alertWind && data.windSpeed > 20) {
        alerts.push({
          id: generateId(),
          city: data.city,
          message: `Gió mạnh ${data.windSpeed}km/h tại ${data.city}.`,
          timestamp: Date.now(),
          read: false,
          type: 'wind'
        });
      }

      if (alertTemp && data.temp > 32) {
        alerts.push({
          id: generateId(),
          city: data.city,
          message: `Nhiệt độ cao ${data.temp}°C tại ${data.city}.`,
          timestamp: Date.now(),
          read: false,
          type: 'temp'
        });
      }
    });

    return alerts;
  }
};