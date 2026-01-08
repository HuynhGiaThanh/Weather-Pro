import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, ChevronDown, ChevronUp, Loader2, Droplets, Wind } from 'lucide-react';
import { weatherService } from '../services/weatherService';
import { WeatherData, TemperatureUnit } from '../types';

interface FavoriteListProps {
  favorites: string[];
  unit: TemperatureUnit;
}

const FavoriteItem: React.FC<{ city: string; unit: TemperatureUnit }> = ({ city, unit }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);

  // This effect handles fetching data whenever the item is expanded
  // or when the unit changes while it's already expanded. This ensures data is never stale.
  useEffect(() => {
    let isMounted = true;

    if (isExpanded) {
      const fetchData = async () => {
        setLoading(true);
        try {
          const weather = await weatherService.getWeather(city, unit);
          if (isMounted) {
            setData(weather);
          }
        } catch (err) {
          if (isMounted) {
            console.error(err);
            setData(null); // Clear data on error
          }
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      };
      fetchData();
    }

    return () => {
      isMounted = false;
    };
  }, [isExpanded, unit, city]);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-all duration-300 hover:shadow-md ${isExpanded ? 'ring-2 ring-primary/20' : ''}`}>
      <button
        type="button"
        className="w-full text-left p-4 flex items-center justify-between bg-slate-50/50 dark:bg-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700"
        onClick={handleToggle}
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isExpanded ? 'bg-primary text-white' : 'bg-blue-50 dark:bg-blue-900/30 text-primary'}`}>
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <span className="font-bold text-slate-800 dark:text-white text-lg">{city}</span>
            <p className="text-xs text-slate-500 dark:text-slate-400">{isExpanded ? 'Nhấn để thu gọn' : 'Nhấn để xem chi tiết'}</p>
          </div>
        </div>
        <div className={`p-2 rounded-full transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-5 h-5" />
        </div>
      </button>

      {isExpanded && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 animate-in slide-in-from-top-2 duration-200">
          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : data ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-4xl font-bold text-slate-800 dark:text-white">{data.temp}°{unit}</div>
                  <div className="text-slate-500 dark:text-slate-400 capitalize font-medium flex items-center gap-1">
                    {data.condition}
                  </div>
                </div>
                <div className="text-right">
                   <Link 
                      to={`/weather/${encodeURIComponent(city)}`}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white transition-colors text-sm font-medium inline-flex items-center gap-2 group"
                    >
                      Xem chi tiết <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="bg-blue-50/50 dark:bg-blue-900/20 p-3 rounded-lg flex items-center gap-3">
                  <Droplets className="w-5 h-5 text-blue-500" />
                  <div>
                    <span className="block text-xs text-slate-400 dark:text-slate-500">Độ ẩm</span>
                    <span className="font-semibold">{data.humidity}%</span>
                  </div>
                </div>
                <div className="bg-teal-50/50 dark:bg-teal-900/20 p-3 rounded-lg flex items-center gap-3">
                  <Wind className="w-5 h-5 text-teal-500" />
                  <div>
                    <span className="block text-xs text-slate-400 dark:text-slate-500">Gió</span>
                    <span className="font-semibold">{data.windSpeed} km/h</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
             <div className="text-center text-red-500 text-sm py-2">Không thể tải dữ liệu</div>
          )}
        </div>
      )}
    </div>
  );
};

const FavoriteList: React.FC<FavoriteListProps> = ({ favorites, unit }) => {
  if (favorites.length === 0) {
    return (
      <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-600">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
          <MapPin className="w-6 h-6 text-slate-400" />
        </div>
        <h3 className="text-lg font-medium text-slate-900 dark:text-white">Chưa có địa điểm yêu thích</h3>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Hãy tìm kiếm và thêm các thành phố vào danh sách của bạn.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4">
      {favorites.map((city) => (
        <FavoriteItem key={city} city={city} unit={unit} />
      ))}
    </div>
  );
};

export default FavoriteList;