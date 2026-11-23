export default function CodeTrace({ lines, activeLine, isError }) {
  return (
    <div className="sub-panel">
      <div className="sub-title">Current line</div>
      <pre className="code-trace">
        {lines.map((line, i) => {
          const active = i + 1 === activeLine;
          const cls = active ? (isError ? "line active error" : "line active") : "line";
          return (
            <div className={cls} key={i}>
              <span className="line-no">{i + 1}</span>
              <span>{line || " "}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
