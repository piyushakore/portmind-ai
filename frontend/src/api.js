import axios from 'axios';
import { localEngine } from './localEngine';

const client = axios.create({
  baseURL: '/api',
  timeout: 2500,
});

let useLocalFallback = null;

async function withFallback(remoteCall, localCall) {
  if (useLocalFallback === true) {
    return localCall();
  }
  try {
    const res = await remoteCall();
    if (res && typeof res === 'object' && ('kpis' in res || 'state' in res || 'simulated' in res)) {
      useLocalFallback = false;
      return res;
    }
    useLocalFallback = true;
    return localCall();
  } catch {
    useLocalFallback = true;
    return localCall();
  }
}

export const api = {
  getState: () =>
    withFallback(
      () => client.get('/state').then((r) => r.data),
      () => localEngine.getState()
    ),
  resetState: () =>
    withFallback(
      () => client.post('/reset').then((r) => r.data),
      () => localEngine.resetState()
    ),
  registerShip: (payload) =>
    withFallback(
      () => client.post('/ships', payload).then((r) => r.data),
      () => localEngine.registerShip(payload)
    ),
  allocateBundle: (payload) =>
    withFallback(
      () => client.post('/allocate', payload).then((r) => r.data),
      () => localEngine.allocateBundle(payload)
    ),
  advanceContainer: (container_id, target_warehouse = null) =>
    withFallback(
      () => client.post('/containers/advance', { container_id, target_warehouse }).then((r) => r.data),
      () => localEngine.advanceContainer(container_id, target_warehouse)
    ),
  refuelVehicle: (vehicleId) =>
    withFallback(
      () => client.post(`/vehicles/${vehicleId}/refuel`).then((r) => r.data),
      () => localEngine.refuelVehicle(vehicleId)
    ),
  toggleCrane: (craneId) =>
    withFallback(
      () => client.post(`/cranes/${craneId}/toggle`).then((r) => r.data),
      () => localEngine.toggleCrane(craneId)
    ),
  executeDispatch: (dispatchId) =>
    withFallback(
      () => client.post(`/dispatches/${dispatchId}/execute`).then((r) => r.data),
      () => localEngine.executeDispatch(dispatchId)
    ),
  simulateRipple: (scenario_type, target_id = null, apply_to_live = true) =>
    withFallback(
      () => client.post('/ripple/simulate', { scenario_type, target_id, apply_to_live }).then((r) => r.data),
      () => localEngine.simulateRipple(scenario_type, target_id, apply_to_live)
    ),
  recoverRipple: (scenario_type, target_id = null) =>
    withFallback(
      () => client.post('/ripple/recover', { scenario_type, target_id }).then((r) => r.data),
      () => localEngine.recoverRipple(scenario_type, target_id)
    ),
  runWhatIf: (params) =>
    withFallback(
      () => client.post('/what-if', params).then((r) => r.data),
      () => localEngine.runWhatIf(params)
    ),
  resolveAlert: (alertId) =>
    withFallback(
      () => client.post(`/alerts/${alertId}/resolve`).then((r) => r.data),
      () => localEngine.resolveAlert(alertId)
    ),
};
