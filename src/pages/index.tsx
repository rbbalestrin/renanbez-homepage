export default async function HomePage() {
  return (
    <>
      <title>Renan Bez</title>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
