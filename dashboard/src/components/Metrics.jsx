export default function Metrics({ stores }) {
  const total = stores.length;
  const ready = stores.filter(s => s.status === "READY").length;
  const provisioning = stores.filter(s => s.status === "PROVISIONING").length;
  const failed = stores.filter(s => s.status === "FAILED").length;
  const deleting = stores.filter(s => s.status === "DELETING").length;

  const Card = ({ label, value, color }) => (
    <div className={`p-4 rounded-lg shadow bg-${color}-100 dark:bg-${color}-900`}>
      <p className="text-sm">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <Card label="Total" value={total} color="gray" />
      <Card label="Ready" value={ready} color="green" />
      <Card label="Provisioning" value={provisioning} color="yellow" />
      <Card label="Failed" value={failed} color="red" />
      <Card label="Deleting" value={deleting} color="blue" />
    </div>
  );
}
