"use client"

import { useTheme } from "next-themes"
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts"

const data = [
  { name: "Pendente", value: 15, color: "#EAB308" },
  { name: "Enviado", value: 25, color: "#3B82F6" },
  { name: "Entregue", value: 35, color: "#128C7E" },
  { name: "Lido", value: 20, color: "#22C55E" },
  { name: "Falha", value: 5, color: "#EF4444" },
]

export function StatusDistribution() {
  const { theme } = useTheme()

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          paddingAngle={2}
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          labelLine={false}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: theme === "dark" ? "#1F2937" : "#FFFFFF",
            borderColor: theme === "dark" ? "#374151" : "#E5E7EB",
            borderRadius: "0.5rem",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
          }}
          formatter={(value) => [`${value}%`, "Porcentagem"]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}
