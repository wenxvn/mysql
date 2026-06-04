"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function MemberRankingChart({ data }: { data: { club: string; members: number }[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 24, left: 0 }}>
          <CartesianGrid stroke="#D9D9DF" vertical={false} />
          <XAxis dataKey="club" tickLine={false} axisLine={false} fontSize={12} interval={0} angle={-12} textAnchor="end" />
          <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#F7F7F8" }} />
          <Bar dataKey="members" name="成员数" fill="#E4002B" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ClubStatsChart({ data }: { data: { name: string; members: number; activities: number; balance: number }[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 28, left: 0 }}>
          <CartesianGrid stroke="#D9D9DF" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} interval={0} angle={-12} textAnchor="end" />
          <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#F7F7F8" }} />
          <Bar dataKey="members" name="成员数" fill="#171717" radius={[2, 2, 0, 0]} />
          <Bar dataKey="activities" name="活动数" fill="#E4002B" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusPieChart({ data }: { data: { status: string; count: number }[] }) {
  const colors = ["#171717", "#E4002B", "#777777", "#D9D9DF"];
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="status" innerRadius={54} outerRadius={86} paddingAngle={2}>
            {data.map((entry, index) => (
              <Cell key={entry.status} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
