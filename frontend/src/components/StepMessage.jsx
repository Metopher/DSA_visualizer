export default function StepMessage({ tone, text }) {
  return <div className={`step-message tone-${tone}`}>{text}</div>;
}
