import OrderFlowTable from '../OrderFlowTable';
export default function PurchaseRequisition() {
  return <OrderFlowTable title="Purchase Requisition" storageKey="ofm_pr" autoFetchInfo="Source: Sales Order" fields={['PR No', 'Date', 'SO Ref', 'Material', 'Qty', 'Required Date']} />;
}
