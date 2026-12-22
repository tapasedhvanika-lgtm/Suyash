import OrderFlowTable from '../OrderFlowTable';
export default function ProductMaster() {
  return <OrderFlowTable title="Product (SFG / FG)" storageKey="ofm_product" fields={['Code', 'Name', 'Category', 'UOM', 'Status']} />;
}
