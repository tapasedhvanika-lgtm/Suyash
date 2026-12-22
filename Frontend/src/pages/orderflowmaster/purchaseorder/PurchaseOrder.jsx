import OrderFlowTable from '../OrderFlowTable';
export default function PurchaseOrder() {
  return <OrderFlowTable title="Purchase Order" storageKey="ofm_po" autoFetchInfo="Source: Purchase Requisition" fields={['PO No', 'Date', 'PR Ref', 'Supplier', 'Item', 'Qty', 'Rate']} />;
}
