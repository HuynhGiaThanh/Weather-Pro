import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { ForecastData, TemperatureUnit } from '../types';

interface ForecastChartProps {
  data: ForecastData[];
  unit: TemperatureUnit;
}

type ChartType = 'temp' | 'humidity' | 'wind';

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-slate-100 shadow-lg rounded-lg">
        <p className="font-bold text-slate-800 mb-1">{label}</p>
        <p className="text-primary font-semibold text-lg">
          {payload[0].value}{unit}
        </p>
        <p className="text-slate-500 text-sm capitalize">
          {payload[0].payload.condition}
        </p>
      </div>
    );
  }
  return null;
};

const ForecastChart: React.FC<ForecastChartProps> = ({ data, unit }) => {
  const [activeChart, setActiveChart] = useState<ChartType>('temp');

  const chartConfig = {
    temp: { label: 'Nhiệt độ', unit: `°${unit}`, color: '#0ea5e9', dataKey: 'temp' },
    humidity: { label: 'Độ ẩm', unit: '%', color: '#3b82f6', dataKey: 'humidity' },
    wind: { label: 'Gió', unit: 'km/h', color: '#14b8a6', dataKey: 'windSpeed' },
  };

  const currentConfig = chartConfig[activeChart];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-100 dark:border-slate-700 h-96 transition-colors duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Dự báo 5 ngày tới</h3>
        
        <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
          {(Object.keys(chartConfig) as ChartType[]).map((type) => (
            <button
              key={type}
              onClick={() => setActiveChart(type)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                activeChart === type 
                  ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-white shadow-sm' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {chartConfig[type].label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis 
            dataKey="day" 
            stroke="#64748b" 
            fontSize={12} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="#64748b" 
            fontSize={12} 
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${value}${currentConfig.unit}`}
          />
          <Tooltip content={<CustomTooltip unit={currentConfig.unit} />} />
          <Line
            key={activeChart} // Force re-render animation when switching tabs
            type="monotone"
            dataKey={currentConfig.dataKey}
            stroke={currentConfig.color}
            strokeWidth={3}
            dot={{ r: 4, fill: currentConfig.color, strokeWidth: 2, stroke: '#fff' }}
            activeDot={{ r: 6, fill: currentConfig.color }}
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ForecastChart;