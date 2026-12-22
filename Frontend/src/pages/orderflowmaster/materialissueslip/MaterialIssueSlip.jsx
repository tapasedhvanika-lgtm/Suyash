import OrderFlowTable from '../OrderFlowTable';
export default function MaterialIssueSlip() {
  return <OrderFlowTable title="Material Issue Slip" storageKey="ofm_mis" autoFetchInfo="Source: Material Requisition" fields={['MIS No', 'Date', 'MR Ref', 'Material', 'Requested Qty', 'Issued Qty']} />;
}
