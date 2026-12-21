import { LuConstruction } from 'react-icons/lu';
import { Card, PageHeader } from '../../components/ui';

// Stand-in for a menu page of the revised design that is not built yet.
export default function ComingSoon({ title }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <div className="coming-soon">
          <LuConstruction size={24} aria-hidden="true" />
          <span>This screen is built in a later step of the panel revision.</span>
        </div>
      </Card>
    </>
  );
}
