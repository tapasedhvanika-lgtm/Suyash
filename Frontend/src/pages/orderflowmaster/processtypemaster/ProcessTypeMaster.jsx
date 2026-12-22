import OrderFlowTable from '../OrderFlowTable';
export default function ProcessTypeMaster() {
  return <OrderFlowTable title="Process Type" storageKey="ofm_process" fields={['Process Name', 'Description', 'Status']} />;
}
