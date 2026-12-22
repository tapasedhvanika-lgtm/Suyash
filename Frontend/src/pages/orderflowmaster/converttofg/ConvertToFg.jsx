import OrderFlowTable from '../OrderFlowTable';
export default function ConvertToFg() {
  return <OrderFlowTable title="Convert to FG" storageKey="ofm_convert_fg" autoFetchInfo="Source: Material In" fields={['Conversion No', 'Date', 'Material In Ref', 'Product', 'Convert Qty']} />;
}
