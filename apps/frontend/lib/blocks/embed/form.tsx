import { EditFormProps } from '../types';
import { FormField } from '@/components/FormField';
import { EmbedBlockConfig, EmbedSchema } from '@trylinky/blocks';
import { Button } from '@trylinky/ui';
import { Form, Formik, FormikHelpers } from 'formik';
import { Loader2 } from 'lucide-react';

export function EditForm({
  initialValues,
  onSave,
  onClose,
}: EditFormProps<EmbedBlockConfig>) {
  const onSubmit = async (
    values: EmbedBlockConfig,
    { setSubmitting }: FormikHelpers<EmbedBlockConfig>
  ) => {
    setSubmitting(true);
    onSave(EmbedSchema.validateSync(values));
  };

  return (
    <Formik<EmbedBlockConfig>
      initialValues={{
        url: initialValues?.url ?? '',
        height: initialValues?.height ?? 600,
        title: initialValues?.title ?? '',
      }}
      validationSchema={EmbedSchema}
      onSubmit={onSubmit}
      enableReinitialize={true}
    >
      {({ isSubmitting, errors, touched }) => (
        <Form className="w-full flex flex-col gap-2">
          <FormField
            label="Embed URL (HTTPS)"
            name="url"
            id="url"
            error={touched.url ? errors.url : undefined}
          />
          <FormField
            label="Height in pixels (200–1600)"
            name="height"
            id="height"
            error={touched.height ? errors.height : undefined}
            type="number"
          />
          <FormField label="Title (optional)" name="title" id="title" />
          <div className="flex shrink-0 justify-between py-4 border-t border-stone-200">
            <Button type="button" variant="secondary" onClick={onClose}>
              ← Cancel
            </Button>
            <Button type="submit">
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
