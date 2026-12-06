export default function Loading() {
  return (
    <main
      style={{
        minHeight: "50vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <p role="status" aria-live="polite" style={{ opacity: 0.75 }}>
        Đang tải nội dung...
      </p>
    </main>
  );
}
