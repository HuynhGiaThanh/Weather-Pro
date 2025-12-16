import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { HourlyData, TemperatureUnit } from '../types';
import { Thermometer } from 'lucide-react';

interface HourlyForecastChartProps {
  data: HourlyData[];
  unit: TemperatureUnit;
}

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-slate-100 shadow-lg rounded-lg">
        <p className="font-bold text-slate-800 mb-1">Lúc {label}</p>
        <p className="text-primary font-semibold text-lg">
          {payload[0].value}°{unit}
        </p>
      </div>
    );
  }
  return null;
};

const HourlyForecastChart: React.FC<HourlyForecastChartProps> = ({ data, unit }) => {
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-100 dark:border-slate-700 transition-colors duration-300">
      <div className="flex items-center mb-6 gap-2">
        <Thermometer className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Dự báo nhiệt độ 24 giờ tới</h3>
      </div>

      <div style={{ width: '100%', height: 200 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis 
              dataKey="time" 
              stroke="#64748b" 
              fontSize={12} 
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tickFormatter={(value, index) => index % 3 === 0 ? value : ''} // Show every 3rd label
            />
            <YAxis 
              stroke="#64748b" 
              fontSize={12} 
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}°${unit}`}
              domain={['dataMin - 2', 'dataMax + 2']}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip unit={unit} />} cursor={{ stroke: '#0ea5e9', strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Line
              type="monotone"
              dataKey="temp"
              stroke="#0ea5e9"
              strokeWidth={3}
              dot={{ r: 4, fill: '#0ea5e9', strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 6, fill: '#0ea5e9' }}
              animationDuration={1000}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default HourlyForecastChart;