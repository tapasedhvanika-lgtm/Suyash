import OrderFlowTable from '../OrderFlowTable';
export default function RawMaterialReceipt() {
  return <OrderFlowTable title="Raw Material Receipt" storageKey="ofm_rm_receipt" autoFetchInfo="Source: Purchase Order (Supplier auto-fetch)" fields={['Receipt No', 'Date', 'PO Ref', 'Supplier', 'Invoice No', 'Received Qty']} />;
}
