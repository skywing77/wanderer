import { SolarSystemStaticInfoRaw } from '@/hooks/Mapper/types';

/**
 * One Thera/Turnur EVE-Scout connection as returned by the P6-3
 * `get_thera_connections` event. `system_static_info` may be an empty object
 * when the backend static-info cache misses, so every field is optional.
 */
export type TheraConnectionRaw = {
  solar_system_id: string;
  system_static_info: Partial<SolarSystemStaticInfoRaw>;
  mass_status: number;
  time_status: number;
  ship_size_type: number;
};

export type TheraConnectionsResponse = {
  connections: TheraConnectionRaw[];
  thera_solar_system_id: string | null;
  turnur_solar_system_id: string | null;
};
