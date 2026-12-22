import OrderFlowTable from '../OrderFlowTable';
export default function TaxConfigMaster() {
  return <OrderFlowTable title="Tax / Invoice Configuration" storageKey="ofm_tax" fields={['Tax Name', 'Rate', 'Invoice Series', 'Status']} />;
}
