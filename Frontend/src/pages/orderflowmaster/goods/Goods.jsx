import OrderFlowTable from '../OrderFlowTable';
export default function Goods() {
  return <OrderFlowTable title="Goods (SFG / FG)" storageKey="ofm_goods" autoFetchInfo="Source: Material Issue Slip" fields={['Goods No', 'Date', 'MIS Ref', 'Output Type', 'Product', 'Output Qty']} />;
}
