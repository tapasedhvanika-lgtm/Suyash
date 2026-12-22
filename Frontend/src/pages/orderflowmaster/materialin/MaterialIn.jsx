import OrderFlowTable from '../OrderFlowTable';
export default function MaterialIn() {
  return <OrderFlowTable title="Material In" storageKey="ofm_mi" autoFetchInfo="Source: Job Work Out Challan" fields={['Inward No', 'Date', 'Challan Ref', 'Received Qty', 'Rejected Qty', 'Short Qty']} />;
}
