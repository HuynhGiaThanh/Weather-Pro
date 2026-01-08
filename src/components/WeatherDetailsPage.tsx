import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, AlertTriangle } from 'lucide-react';
import WeatherCard from './WeatherCard';
import HourlyForecastChart from './HourlyForecastChart';
import ForecastChart from './ForecastChart';
import ForecastList from './ForecastList';
import { weatherService } from '../services/weatherService';
import { WeatherData, ForecastData, User, TemperatureUnit, HourlyData } from '../types';
import { useAIChat } from '../contexts/AIChatContext';

interface WeatherDetailsPageProps {
  user: User;
  unit: TemperatureUnit;
  onUpdateFavorites: (favorites: string[]) => void;
}

const WeatherDetailsPage: React.FC<WeatherDetailsPageProps> = ({ user, unit, onUpdateFavorites }) => {
  const { city } = useParams<{ city: string }>();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastData[]>([]);
  const [hourly, setHourly] = useState<HourlyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favLoading, setFavLoading] = useState(false);
  const { setCurrentCity } = useAIChat();

  const isFavorite = user.favorites.includes(decodeURIComponent(city || ''));

  useEffect(() => {
    const fetchData = async () => {
      if (!city) return;
      setLoading(true);
      setError('');
      try {
        const decodedCity = decodeURIComponent(city);
        const [weatherData, forecastData, hourlyData] = await Promise.all([
          weatherService.getWeather(decodedCity, unit),
          weatherService.getForecast(decodedCity, unit),
          weatherService.getHourlyForecast(decodedCity, unit)
        ]);
        setWeather(weatherData);
        setForecast(forecastData);
        setHourly(hourlyData);
        setCurrentCity(decodedCity); // Cập nhật thành phố cho AI
      } catch (err) {
        setError('Không thể tải dữ liệu thời tiết. Vui lòng thử lại.');
        setCurrentCity(null); // Xóa context khi có lỗi
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => setCurrentCity(null); // Cleanup khi component unmount

  }, [city, unit, setCurrentCity]);

  const handleToggleFavorite = async () => {
    if (!city) return;
    setFavLoading(true);
    try {
      const decodedCity = decodeURIComponent(city);
      let updatedUser;
      if (isFavorite) {
        updatedUser = await weatherService.removeFavorite(user, decodedCity);
      } else {
        updatedUser = await weatherService.addFavorite(user, decodedCity);
      }
      onUpdateFavorites(updatedUser.favorites);
    } catch (err) {
      console.error(err);
    } finally {
      setFavLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-slate-500">Đang tải dữ liệu thời tiết...</p>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Đã xảy ra lỗi</h2>
        <p className="text-slate-500 dark:text-slate-400">{error || 'Không tìm thấy thông tin thành phố'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <WeatherCard 
        data={weather} 
        isFavorite={isFavorite}
        unit={unit}
        onToggleFavorite={handleToggleFavorite}
        isLoadingFavorite={favLoading}
      />
      <HourlyForecastChart data={hourly} unit={unit} />
      <ForecastChart data={forecast} unit={unit} />
      <ForecastList data={forecast} unit={unit} />
    </div>
  );
};

export default WeatherDetailsPage;