import axios from "axios";
import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { ApiMeta, ApiResponse, ApiVehicle, ApiVehicleSeat, ApiVehicleType, VehicleStatus } from "@/types/api";

export async function getVehicles(params?: {
  status?: string;
  class?: string;
  vehicle_type_id?: number;
  page?: number;
  per_page?: number;
}): Promise<{ data: ApiVehicle[]; meta?: ApiMeta }> {
  const res = await api.get<ApiResponse<ApiVehicle[]>>(ENDPOINTS.vehicles, { params });
  return { data: res.data.data ?? [], meta: res.data.meta };
}

export async function getVehicleTypes(): Promise<ApiVehicleType[]> {
  const res = await api.get<ApiResponse<ApiVehicleType[]>>(ENDPOINTS.vehicleTypes);
  return res.data.data ?? [];
}

export async function createVehicleType(payload: { type_name: string; description?: string }): Promise<ApiVehicleType> {
  const res = await api.post<ApiResponse<ApiVehicleType>>(ENDPOINTS.vehicleTypes, payload);
  return res.data.data;
}

export async function updateVehicleType(
  id: number,
  payload: { type_name: string; description?: string }
): Promise<ApiVehicleType> {
  const res = await api.put<ApiResponse<ApiVehicleType>>(`${ENDPOINTS.vehicleTypes}/${id}`, payload);
  return res.data.data;
}

export async function deleteVehicleType(id: number): Promise<void> {
  await api.delete(`${ENDPOINTS.vehicleTypes}/${id}`);
}

export async function createVehicle(payload: {
  license_plate: string;
  seat_capacity: number;
  vehicle_class: "normal" | "vip";
  vehicle_type_id: number;
  facilities?: string[];
  image?: string;
}): Promise<ApiVehicle> {
  const res = await api.post<ApiResponse<ApiVehicle>>(ENDPOINTS.vehicles, payload);
  return res.data.data;
}

export async function updateVehicle(
  id: number,
  payload: {
    license_plate: string;
    seat_capacity: number;
    vehicle_class: "normal" | "vip";
    vehicle_type_id: number;
    facilities?: string[];
    image?: string;
  }
): Promise<ApiVehicle> {
  const res = await api.put<ApiResponse<ApiVehicle>>(`${ENDPOINTS.vehicles}/${id}`, payload);
  return res.data.data;
}

export async function updateVehicleStatus(id: number, status: VehicleStatus): Promise<void> {
  await api.patch(`${ENDPOINTS.vehicles}/${id}/status`, { status });
}

export async function getVehicleSeats(vehicleId: number): Promise<ApiVehicleSeat[]> {
  const res = await api.get<ApiResponse<ApiVehicleSeat[]>>(`${ENDPOINTS.vehicles}/${vehicleId}/seats`);
  return res.data.data ?? [];
}

export async function generateVehicleSeats(vehicleId: number, rows: number, columns: number): Promise<ApiVehicleSeat[]> {
  const res = await api.post<ApiResponse<ApiVehicleSeat[]>>(`${ENDPOINTS.vehicles}/${vehicleId}/seats/generate`, {
    rows,
    columns,
  });
  return res.data.data ?? [];
}

export async function createVehicleSeat(
  vehicleId: number,
  payload: { seat_number: string; seat_row: number; seat_column: number }
): Promise<ApiVehicleSeat> {
  const res = await api.post<ApiResponse<ApiVehicleSeat>>(
    `${ENDPOINTS.vehicles}/${vehicleId}/seats`,
    payload
  );
  return res.data.data;
}

export async function updateVehicleSeat(
  vehicleId: number,
  seatId: number,
  payload: { seat_number: string; seat_row: number; seat_column: number }
): Promise<ApiVehicleSeat> {
  try {
    const res = await api.put<ApiResponse<ApiVehicleSeat>>(
      `${ENDPOINTS.vehicles}/${vehicleId}/seats/${seatId}`,
      payload
    );
    return res.data.data;
  } catch (err) {
    if (
      axios.isAxiosError(err) &&
      (err.response?.status === 404 || err.response?.status === 405)
    ) {
      const res = await api.patch<ApiResponse<ApiVehicleSeat>>(
        `${ENDPOINTS.vehicles}/${vehicleId}/seats/${seatId}`,
        payload
      );
      return res.data.data;
    }
    throw err;
  }
}

export async function deleteVehicleSeat(vehicleId: number, seatId: number): Promise<void> {
  await api.delete(`${ENDPOINTS.vehicles}/${vehicleId}/seats/${seatId}`);
}
