import React from 'react';
import { Cloud, CloudRain, Sun, Wind, Droplets, Thermometer, Eye, Leaf, Sunrise, Sunset, CheckCircle2 } from 'lucide-react';
import { WeatherData, TemperatureUnit } from '../types';

interface WeatherCardProps {
  data: WeatherData;
  isFavorite: boolean;
  unit: TemperatureUnit;
  onToggleFavorite: () => void;
  isLoadingFavorite: boolean;
  hideFavorite?: boolean;
}

const WeatherCard: React.FC<WeatherCardProps> = ({ data, isFavorite, unit, onToggleFavorite, isLoadingFavorite, hideFavorite }) => {
  const getIcon = () => {
    switch (data.icon) {
      case 'Sun': return <Sun className="w-20 h-20 text-amber-500" />;
      case 'CloudRain': return <CloudRain className="w-20 h-20 text-blue-500" />;
      default: return <Cloud className="w-20 h-20 text-slate-400" />;
    }
  };

  const getAqiInfo = (aqi: number) => {
    if (aqi <= 50) return { text: 'Tốt', color: 'text-green-500', bgColor: 'bg-green-50/50 dark:bg-green-900/20', hoverBgColor: 'hover:bg-green-50 dark:hover:bg-green-900/30' };
    if (aqi <= 100) return { text: 'Trung bình', color: 'text-yellow-500', bgColor: 'bg-yellow-50/50 dark:bg-yellow-900/20', hoverBgColor: 'hover:bg-yellow-50 dark:hover:bg-yellow-900/30' };
    if (aqi <= 150) return { text: 'Kém', color: 'text-orange-500', bgColor: 'bg-orange-50/50 dark:bg-orange-900/20', hoverBgColor: 'hover:bg-orange-50 dark:hover:bg-orange-900/30' };
    if (aqi <= 200) return { text: 'Xấu', color: 'text-red-500', bgColor: 'bg-red-50/50 dark:bg-red-900/20', hoverBgColor: 'hover:bg-red-50 dark:hover:bg-red-900/30' };
    if (aqi <= 300) return { text: 'Rất xấu', color: 'text-purple-500', bgColor: 'bg-purple-50/50 dark:bg-purple-900/20', hoverBgColor: 'hover:bg-purple-50 dark:hover:bg-purple-900/30' };
    return { text: 'Nguy hại', color: 'text-rose-700', bgColor: 'bg-rose-50/50 dark:bg-rose-900/20', hoverBgColor: 'hover:bg-rose-50 dark:hover:bg-rose-900/30' };
  };

  const getLifestyleSuggestions = (weatherData: WeatherData): string[] => {
    const suggestions: string[] = [];
    const { condition, uvIndex, temp, aqi } = weatherData;

    // Rain suggestion
    if (condition.toLowerCase().includes('mưa') || condition.toLowerCase().includes('giông')) {
      suggestions.push("Nhớ mang ô hoặc áo mưa khi ra ngoài.");
      suggestions.push("Hạn chế rửa xe hoặc phơi đồ ngoài trời hôm nay.");
    }

    // Sun/UV suggestion
    if (uvIndex > 5) {
      suggestions.push(`Chỉ số UV ở mức cao (${uvIndex}), hãy bôi kem chống nắng và đeo kính râm.`);
    }

    // Temperature suggestions
    if (unit === 'C' && temp > 32) {
      suggestions.push("Trời nóng, uống nhiều nước và hạn chế ra ngoài vào giữa trưa.");
    } else if (unit === 'F' && temp > 90) {
      suggestions.push("Trời nóng, uống nhiều nước và hạn chế ra ngoài vào giữa trưa.");
    } else if (unit === 'C' && temp < 15) {
      suggestions.push("Trời lạnh, nhớ mặc ấm để bảo vệ sức khỏe, cẩn thận cảm cúm.");
    } else if (unit === 'F' && temp < 59) {
      suggestions.push("Trời lạnh, nhớ mặc ấm để bảo vệ sức khỏe, cẩn thận cảm cúm.");
    }

    // AQI suggestion
    if (aqi > 100) {
      suggestions.push("Chất lượng không khí không tốt, nên đeo khẩu trang khi ra đường.");
    }

    return suggestions.length > 0 ? suggestions : ["Thời tiết khá dễ chịu, một ngày tuyệt vời cho các hoạt động của bạn!"];
  };

  const aqiInfo = getAqiInfo(data.aqi);
  const suggestions = getLifestyleSuggestions(data);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 md:p-8 border border-slate-100 dark:border-slate-700 overflow-hidden relative transition-colors duration-300">
      <div className="absolute top-0 right-0 p-4">
        {!hideFavorite && (
          <button
            onClick={onToggleFavorite}
            disabled={isLoadingFavorite}
            className={`p-2 rounded-full transition-all ${
              isFavorite 
                ? 'bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40' 
                : 'bg-slate-50 dark:bg-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'
            }`}
            title={isFavorite ? "Xóa khỏi yêu thích" : "Thêm vào yêu thích"}
          >
            <svg
              className={`w-6 h-6 ${isFavorite ? 'fill-current' : 'fill-none'}`}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8 mb-8">
        <div className="flex items-center gap-6">
          <div className="flex-shrink-0 animate-bounce-slow filter drop-shadow-md">
            {getIcon()}
          </div>
          
          <div>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-1">{data.city}</h2>
            <p className="text-slate-500 dark:text-slate-400 capitalize text-lg font-medium">{data.condition}</p>
          </div>
        </div>

        <div className="flex-grow lg:text-right">
          <div className="text-6xl font-bold text-slate-900 dark:text-white tracking-tight flex items-start lg:justify-end">
            {data.temp}
            <span className="text-2xl text-slate-400 mt-2 font-normal">°{unit}</span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Cảm giác như {data.feelsLike}°{unit}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Humidity */}
        <div className="bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
          <Droplets className="w-5 h-5 text-blue-500" />
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Độ ẩm</span>
          <span className="text-lg font-bold text-slate-700 dark:text-slate-200">{data.humidity}%</span>
        </div>

        {/* Wind */}
        <div className="bg-teal-50/50 dark:bg-teal-900/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors">
          <Wind className="w-5 h-5 text-teal-500" />
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Gió</span>
          <span className="text-lg font-bold text-slate-700 dark:text-slate-200">{data.windSpeed} km/h</span>
        </div>

        {/* UV Index */}
        <div className="bg-amber-50/50 dark:bg-amber-900/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors">
          <Sun className="w-5 h-5 text-amber-500" />
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Chỉ số UV</span>
          <span className="text-lg font-bold text-slate-700 dark:text-slate-200">{data.uvIndex}</span>
        </div>

        {/* AQI */}
        <div className={`${aqiInfo.bgColor} ${aqiInfo.hoverBgColor} p-4 rounded-xl flex flex-col justify-center gap-2 transition-colors`}>
          <div className="flex items-center gap-2 self-start">
            <Leaf className={`w-5 h-5 ${aqiInfo.color}`} />
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">AQI - <span className={aqiInfo.color}>{aqiInfo.text}</span></span>
          </div>
          <div className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs w-full">
            <span className="text-slate-500 dark:text-slate-400">PM2.5</span>
            <span className="font-bold text-slate-700 dark:text-slate-200 text-right">{data.pm2_5} <span className="font-normal text-slate-400">µg/m³</span></span>
            <span className="text-slate-500 dark:text-slate-400">PM10</span>
            <span className="font-bold text-slate-700 dark:text-slate-200 text-right">{data.pm10} <span className="font-normal text-slate-400">µg/m³</span></span>
          </div>
        </div>

        {/* Visibility */}
        <div className="bg-emerald-50/50 dark:bg-emerald-900/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors">
          <Eye className="w-5 h-5 text-emerald-500" />
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Tầm nhìn</span>
          <span className="text-lg font-bold text-slate-700 dark:text-slate-200">{data.visibility} km</span>
        </div>

        {/* Sun times */}
        <div className="bg-orange-50/50 dark:bg-orange-900/20 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-1 hover:bg-orange-50 dark:hover:bg-orange-900/30 transition-colors">
           <div className="flex items-center gap-1">
             <Sunrise className="w-3 h-3 text-orange-500" />
             <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{data.sunrise}</span>
           </div>
           <div className="w-full h-px bg-orange-200 dark:bg-orange-800 my-1"></div>
           <div className="flex items-center gap-1">
             <Sunset className="w-3 h-3 text-indigo-500" />
             <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{data.sunset}</span>
           </div>
        </div>
      </div>
      
      <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
        <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-4 uppercase tracking-wider">Gợi ý sinh hoạt</h4>
        <ul className="space-y-2.5">
          {suggestions.map((suggestion, index) => (
            <li key={index} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>{suggestion}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default WeatherCard;