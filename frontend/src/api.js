import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

export const api = {
  getState: () => client.get('/state').then((r) => r.data),
  resetState: () => client.post('/reset').then((r) => r.data),
  registerShip: (payload) => client.post('/ships', payload).then((r) => r.data),
  allocateBundle: (payload) => client.post('/allocate', payload).then((r) => r.data),
  advanceContainer: (container_id, target_warehouse = null) =>
    client.post('/containers/advance', { container_id, target_warehouse }).then((r) => r.data),
  refuelVehicle: (vehicleId) => client.post(`/vehicles/${vehicleId}/refuel`).then((r) => r.data),
  toggleCrane: (craneId) => client.post(`/cranes/${craneId}/toggle`).then((r) => r.data),
  executeDispatch: (dispatchId) => client.post(`/dispatches/${dispatchId}/execute`).then((r) => r.data),
  simulateRipple: (scenario_type, target_id = null, apply_to_live = true) =>
    client.post('/ripple/simulate', { scenario_type, target_id, apply_to_live }).then((r) => r.data),
  recoverRipple: (scenario_type, target_id = null) =>
    client.post('/ripple/recover', { scenario_type, target_id }).then((r) => r.data),
  runWhatIf: (params) => client.post('/what-if', params).then((r) => r.data),
  resolveAlert: (alertId) => client.post(`/alerts/${alertId}/resolve`).then((r) => r.data),
};
