import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { fetchStores } from "../api/stores";

export default function StoreDetails() {
  const { id } = useParams();
  const [store, setStore] = useState(null);

  useEffect(() => {
    async function load() {
      const data = await fetchStores();
      const found = data.find(s => s.id === id);
      setStore(found);
    }
    load();
  }, [id]);

  if (!store) return <p>Loading...</p>;

  return (
    <div className="space-y-4">
      <Link to="/" className="text-blue-500">← Back</Link>

      <div className="p-6 bg-white dark:bg-gray-800 rounded shadow">
        <h2 className="text-xl font-bold">{store.name}</h2>

        <p><b>Status:</b> {store.status}</p>
        <p><b>Type:</b> {store.type}</p>
        <p><b>Namespace:</b> {store.namespace}</p>
        <p><b>Domain:</b> {store.domain}</p>
      </div>
    </div>
  );
}
