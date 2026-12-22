import OrderFlowTable from '../OrderFlowTable';
export default function JobWorkOutChallan() {
  return <OrderFlowTable title="Job Work Out Challan" storageKey="ofm_jwo" autoFetchInfo="Source: Goods (SFG)" fields={['Challan No', 'Date', 'Job Worker', 'Process Type', 'SFG Item', 'Qty Sent']} />;
}
