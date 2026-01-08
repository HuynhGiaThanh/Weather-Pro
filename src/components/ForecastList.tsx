import React from 'react';
import { Calendar, Thermometer, Droplets, Wind } from 'lucide-react';
import { ForecastData, TemperatureUnit } from '../types';

interface ForecastListProps {
  data: ForecastData[];
  unit: TemperatureUnit;
}

const ForecastList: React.FC<ForecastListProps> = ({ data, unit }) => {
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-100 dark:border-slate-700 transition-colors duration-300">
      <div className="flex items-center mb-4 gap-2">
        <Calendar className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Dự báo 7 ngày tới</h3>
      </div>
      <div className="space-y-3">
        {data.map((day) => (
          <div key={day.day} className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-700/30 rounded-lg">
            <div className="w-1/4">
              <p className="font-bold text-slate-800 dark:text-slate-100">{day.day}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{day.condition}</p>
            </div>
            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-sm w-1/4 justify-center">
              <Thermometer className="w-4 h-4 text-red-500" />
              <span>{day.temp}°{unit}</span>
            </div>
            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-sm w-1/4 justify-center">
              <Droplets className="w-4 h-4 text-blue-500" />
              <span>{day.humidity}%</span>
            </div>
            <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-sm w-1/4 justify-end">
              <Wind className="w-4 h-4 text-teal-500" />
              <span>{day.windSpeed} km/h</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ForecastList;