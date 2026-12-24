import { ORDER_RULES, ORDER_TOPICS } from '../tasks/build/wordOrder';

export default function OrderRules() {
  return (
    <div className="sheet">
      <ul className="dict">
        {Object.entries(ORDER_RULES).map(([id, rule]) => (
          <li key={id}>
            <p className="dict__text py-1">
              <b>{ORDER_TOPICS[id]}</b>
              <span className="block text-muted">{rule}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
