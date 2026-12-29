import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

export default function PageHead({ title, text, add }) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <title>{`${title} | HomeTrace`}</title>
      <div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {text && <p className="mt-1.5 text-muted">{text}</p>}
      </div>
      {add && <Link to="/agent/listings/new" className="btn btn-brand"><Plus size={19} /> Add property</Link>}
    </div>
  );
}
