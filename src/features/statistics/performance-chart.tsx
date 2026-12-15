"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

type Point = { label: string; goals: number; assists: number; id: string };

export function PerformanceChart({ data }: { data: Point[] }) {
  return (
    <div className="card">
      <div className="row between chart-header">
        <b>Đóng góp theo trận</b><small>6 trận gần nhất</small>
      </div>
      {data.length ? (
        <>
          <div className="chart-plot">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 280, height: 146 }}>
              <BarChart data={data} margin={{ top: 24, right: 2, bottom: 0, left: 2 }} barGap={4}>
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#5d6e63", fontSize: 11 }} interval={0} />
                <Tooltip />
                <Bar dataKey="goals" name="Bàn thắng" fill="#093d2d" radius={[4, 4, 0, 0]} maxBarSize={14} isAnimationActive={false} />
                <Bar dataKey="assists" name="Kiến tạo" fill="#d4b568" stroke="#946d1c" strokeWidth={1} radius={[4, 4, 0, 0]} maxBarSize={14} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend" aria-hidden="true">
            <small><i className="chart-goals" />Bàn thắng</small><small><i className="chart-assists" />Kiến tạo</small>
          </div>
          <table className="sr-only">
            <caption>Đóng góp của cầu thủ theo trận</caption>
            <thead><tr><th scope="col">Ngày</th><th scope="col">Bàn thắng</th><th scope="col">Kiến tạo</th></tr></thead>
            <tbody>
              {data.map((point) => <tr key={point.id}><th scope="row">{point.label}</th><td>{point.goals}</td><td>{point.assists}</td></tr>)}
            </tbody>
          </table>
        </>
      ) : <p className="empty-state">Chưa có dữ liệu thi đấu.</p>}
    </div>
  );
}
