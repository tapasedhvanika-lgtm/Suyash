import OrderFlowTable from '../OrderFlowTable';
export default function SalesOrder() {
  return <OrderFlowTable title="Sales Order" storageKey="ofm_so" fields={['SO No', 'Date', 'Customer', 'Item', 'Qty', 'Rate', 'Delivery Date']} />;
}
