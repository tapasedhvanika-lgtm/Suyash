import OrderFlowTable from '../OrderFlowTable';
export default function SalesInvoice() {
  return <OrderFlowTable title="Sales Invoice" storageKey="ofm_invoice" autoFetchInfo="Source: Sales Order" fields={['Invoice No', 'Date', 'SO Ref', 'Item', 'Qty', 'Rate', 'Tax', 'Total']} />;
}
