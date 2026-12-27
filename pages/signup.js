export default function Signup() { return null; }
export function getServerSideProps({ query }) {
  const next = typeof query.next === 'string' ? `&next=${encodeURIComponent(query.next)}` : '';
  return { redirect: { destination: `/login?mode=signup${next}`, permanent: false } };
}