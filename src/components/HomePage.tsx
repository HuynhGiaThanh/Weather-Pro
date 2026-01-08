import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, MapPin } from 'lucide-react';
import FavoriteList from './FavoriteList';
import { TemperatureUnit } from '../types';
import { weatherService } from '../services/weatherService';

interface HomePageProps {
  favorites: string[];
  unit: TemperatureUnit;
}

const HomePage: React.FC<HomePageProps> = ({ favorites, unit }) => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<string>('Đang yêu cầu quyền truy cập vị trí...');
  const geolocationRan = useRef(false);
  const favoritesRef = useRef(favorites);

  // Keep the ref updated with the latest favorites without causing re-renders of other effects
  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  useEffect(() => {
    // This effect should only run once on mount to get the location.
    if (geolocationRan.current) return;
    geolocationRan.current = true;

    let navigationTimeout: number;

    if (!navigator.geolocation) {
      setStatus('Trình duyệt không hỗ trợ định vị. Chuyển hướng đến địa điểm mặc định...');
      navigationTimeout = setTimeout(() => navigate('/weather/Hanoi'), 1500);
    } else {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          setStatus('Đã có tọa độ, đang tìm kiếm thành phố...');
          try {
            const city = await weatherService.getCityByCoords(position.coords.latitude, position.coords.longitude);
            navigate(`/weather/${encodeURIComponent(city)}`);
          } catch (error) {
            console.error("Error getting city from coords:", error);
            setStatus('Không thể tìm thành phố. Chuyển hướng đến địa điểm mặc định...');
            const currentFavorites = favoritesRef.current;
            navigationTimeout = setTimeout(() => navigate(currentFavorites?.[0] ? `/weather/${encodeURIComponent(currentFavorites[0])}` : '/weather/Hanoi'), 1500);
          }
        },
        (error) => {
          const currentFavorites = favoritesRef.current;
          const fallbackUrl = currentFavorites?.[0] ? `/weather/${encodeURIComponent(currentFavorites[0])}` : '/weather/Hanoi';
          if (error.code === error.PERMISSION_DENIED) {
            setStatus('Bạn đã từ chối quyền truy cập vị trí. Chuyển hướng...');
          } else {
            setStatus('Lỗi khi lấy vị trí của bạn. Chuyển hướng...');
          }
          navigationTimeout = setTimeout(() => navigate(fallbackUrl), 1500);
        }
      );
    }

    // Cleanup function to clear the timeout if the component unmounts
    return () => {
      if (navigationTimeout) {
        clearTimeout(navigationTimeout);
      }
    };
  }, [navigate]); // This effect now runs only once on mount.

  return (
    <div className="space-y-8">
      <div className="text-center p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <MapPin className="w-8 h-8 text-primary mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Chào mừng đến WeatherPro</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {status}</p>
      </div>
      <FavoriteList favorites={favorites} unit={unit} />
    </div>
  );
};

export default HomePage;