import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { ShortLinkDomainField } from "@/components/short-link-domain-field";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Switch } from "@/components/ui/switch";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useShopCatalogs } from "@/features/business/api/use-shop-catalogs";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { ShopCatalogActions } from "@/features/business/components/shop-catalog-actions";
import { ShopCatalogBadges } from "@/features/business/components/shop-catalog-badges";
import { ShopCatalogLinkDialog } from "@/features/business/components/shop-catalog-link-dialog";
import { shopCatalogSourceSummary } from "@/features/business/lib/shop-catalogs";
import { SourceChecklist } from "@/features/business/components/source-checklist";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage-locations";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  SHOP_CATALOG_EDITOR_SKELETON_SECTIONS,
  SHOP_CATALOG_GUID_PARAM,
  SHOP_CATALOGS_PATH,
  shopCatalogLinkPath,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { ShopCatalogEditorFormProps } from "@/lib/interfaces/shop-catalogs";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CARD_RESERVATION_HOLD_DAY_CHOICES,
  SHOP_CATALOG_RESERVATION_POLICY_MAX_LENGTH,
  shopCatalogFormSchema,
  toShopCatalogFormValues,
  type ShopCatalogFormValues,
} from "@magic-vault/shared";
import { IconBuildingStore, IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

function ShopCatalogEditorForm({ catalog, isSaving, onSubmit }: ShopCatalogEditorFormProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();
  const { activeOrg } = useOrg();
  const nameId = useId();
  const showPricesId = useId();
  const showPricesDescriptionId = useId();
  const showsScansId = useId();
  const showsScansDescriptionId = useId();
  const canChooseScanVisibility = useFeatureFlag("shareLinkScanVisibility");
  const isPublicId = useId();
  const isPublicDescriptionId = useId();
  const allowsReservationsId = useId();
  const allowsReservationsDescriptionId = useId();
  const reservationsRequireAccountId = useId();
  const reservationsRequireAccountDescriptionId = useId();
  const reservationPolicyId = useId();
  const reservationPolicyDescriptionId = useId();
  const canWriteReservationPolicy = useFeatureFlag("catalogReservationPolicy");
  const isKioskId = useId();
  const isKioskDescriptionId = useId();
  const canUseKiosk = useFeatureFlag("kioskCatalogs");
  const acceptsTradeOffersId = useId();
  const acceptsTradeOffersDescriptionId = useId();
  const canAcceptTradeOffers = useFeatureFlag("catalogTradeOffers");
  const sourcesId = useId();
  const { data: collections = [] } = useQuery(collectionsQueryOptions);
  const { data: storageLocations = [] } = useQuery(storageLocationsQueryOptions(activeOrg?.id));
  const savedValues = useMemo(() => toShopCatalogFormValues(catalog), [catalog]);
  const form = useForm<ShopCatalogFormValues>({
    resolver: zodResolver(shopCatalogFormSchema),
    values: savedValues,
    resetOptions: { keepDirtyValues: true },
  });
  const allowsReservations = useWatch({ control: form.control, name: "allowsReservations" });
  const isKiosk = useWatch({ control: form.control, name: "isKiosk" }) && canUseKiosk;
  const { errors, isDirty } = form.formState;
  const [leavePath, setLeavePath] = useState<string | null>(null);

  useEffect(() => {
    if (leavePath) navigate(leavePath);
  }, [leavePath, navigate]);

  const submit = form.handleSubmit((values) =>
    onSubmit(values, (savedGuid) =>
      setLeavePath(catalog ? SHOP_CATALOGS_PATH : shopCatalogLinkPath(savedGuid)),
    ),
  );

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-4 md:gap-2">
      <div className="grid flex-1 content-start grid-cols-1 items-start gap-4 md:gap-2 lg:grid-cols-2">
        <SettingsSections>
          <SettingsSection heading={t("shopCatalogs.editor.detailsHeading")}>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor={nameId}>{t("shopCatalogs.nameLabel")}</FieldLabel>
              <Input
                id={nameId}
                placeholder={t("shopCatalogs.namePlaceholder")}
                {...form.register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>
          </SettingsSection>

          <SettingsSection
            heading={t("shopCatalogs.editor.contentsHeading")}
            description={t("shopCatalogs.dialogDescription")}
          >
            <Field data-invalid={!!errors.collectionGuids}>
              <Controller
                control={form.control}
                name="collectionGuids"
                render={({ field }) => (
                  <SourceChecklist
                    idPrefix={`${sourcesId}-collection`}
                    label={t("shopCatalogs.collectionsLabel")}
                    options={collections.map((collection) => ({
                      guid: collection.guid,
                      name: collection.name,
                    }))}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              <FieldError errors={[errors.collectionGuids]} />
            </Field>
            <Controller
              control={form.control}
              name="storageLocationGuids"
              render={({ field }) => (
                <SourceChecklist
                  idPrefix={`${sourcesId}-location`}
                  label={t("shopCatalogs.storageLocationsLabel")}
                  options={storageLocations.map((location) => ({
                    guid: location.guid,
                    name: location.name,
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <p className="text-xs text-foreground/70">{t("shopCatalogs.inventoryNote")}</p>
          </SettingsSection>
        </SettingsSections>
        <SettingsSections>
          <SettingsSection heading={t("shopCatalogs.editor.visibilityHeading")}>
            <Controller
              control={form.control}
              name="showsPrices"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor={showPricesId}>{t("shopCatalogs.showPrices")}</FieldLabel>
                    <FieldDescription id={showPricesDescriptionId}>
                      {t("shopCatalogs.showPricesDescription")}
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id={showPricesId}
                    aria-describedby={showPricesDescriptionId}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </Field>
              )}
            />
            {canChooseScanVisibility && (
              <Controller
                control={form.control}
                name="showsScans"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor={showsScansId}>{t("shopCatalogs.showScans")}</FieldLabel>
                      <FieldDescription id={showsScansDescriptionId}>
                        {t("shopCatalogs.showScansDescription")}
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id={showsScansId}
                      aria-describedby={showsScansDescriptionId}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            )}
            <Controller
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor={isPublicId}>{t("shopCatalogs.isPublic")}</FieldLabel>
                    <FieldDescription id={isPublicDescriptionId}>
                      {t("shopCatalogs.isPublicDescription")}
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id={isPublicId}
                    aria-describedby={isPublicDescriptionId}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="shortDomain"
              render={({ field }) => (
                <ShortLinkDomainField use="catalog" value={field.value} onChange={field.onChange} />
              )}
            />
          </SettingsSection>

          <SettingsSection heading={t("shopCatalogs.editor.reservationsHeading")}>
            <Controller
              control={form.control}
              name="allowsReservations"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor={allowsReservationsId}>
                      {t("shopCatalogs.allowsReservations")}
                    </FieldLabel>
                    <FieldDescription id={allowsReservationsDescriptionId}>
                      {t("shopCatalogs.allowsReservationsDescription")}
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id={allowsReservationsId}
                    aria-describedby={allowsReservationsDescriptionId}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </Field>
              )}
            />
            {allowsReservations && (
              <Controller
                control={form.control}
                name="reservationHoldDays"
                render={({ field }) => (
                  <Field>
                    <span className="text-control font-medium">
                      {t("shopCatalogs.reservationHoldLabel")}
                    </span>
                    <ResponsiveSegmented
                      label={t("shopCatalogs.reservationHoldLabel")}
                      items={CARD_RESERVATION_HOLD_DAY_CHOICES.map((days) => ({
                        key: String(days),
                        label: t("shopCatalogs.reservationHoldDays", { count: days }),
                      }))}
                      value={String(field.value)}
                      onChange={(days) => field.onChange(Number(days))}
                    />
                    <FieldDescription>{t("shopCatalogs.reservationHoldDescription")}</FieldDescription>
                  </Field>
                )}
              />
            )}
            {allowsReservations && canWriteReservationPolicy && (
              <Field data-invalid={!!errors.reservationPolicy}>
                <FieldLabel htmlFor={reservationPolicyId}>{t("shopCatalogs.reservationPolicyLabel")}</FieldLabel>
                <Textarea
                  id={reservationPolicyId}
                  rows={5}
                  maxLength={SHOP_CATALOG_RESERVATION_POLICY_MAX_LENGTH}
                  placeholder={t("shopCatalogs.reservationPolicyPlaceholder")}
                  aria-describedby={reservationPolicyDescriptionId}
                  {...form.register("reservationPolicy")}
                />
                <FieldDescription id={reservationPolicyDescriptionId}>
                  {t("shopCatalogs.reservationPolicyDescription")}
                </FieldDescription>
                <FieldError errors={[errors.reservationPolicy]} />
              </Field>
            )}
            {allowsReservations && canUseKiosk && (
              <Controller
                control={form.control}
                name="isKiosk"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor={isKioskId}>{t("shopCatalogs.isKiosk")}</FieldLabel>
                      <FieldDescription id={isKioskDescriptionId}>
                        {t("shopCatalogs.isKioskDescription")}
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id={isKioskId}
                      aria-describedby={isKioskDescriptionId}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            )}
            {allowsReservations && !isKiosk && (
              <Controller
                control={form.control}
                name="reservationsRequireAccount"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor={reservationsRequireAccountId}>
                        {t("shopCatalogs.reservationsRequireAccount")}
                      </FieldLabel>
                      <FieldDescription id={reservationsRequireAccountDescriptionId}>
                        {t("shopCatalogs.reservationsRequireAccountDescription")}
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id={reservationsRequireAccountId}
                      aria-describedby={reservationsRequireAccountDescriptionId}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            )}
          </SettingsSection>

          {canAcceptTradeOffers && !isKiosk && (
            <SettingsSection heading={t("shopCatalogs.editor.tradeOffersHeading")}>
              <Controller
                control={form.control}
                name="acceptsTradeOffers"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor={acceptsTradeOffersId}>
                        {t("shopCatalogs.acceptsTradeOffers")}
                      </FieldLabel>
                      <FieldDescription id={acceptsTradeOffersDescriptionId}>
                        {t("shopCatalogs.acceptsTradeOffersDescription")}
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id={acceptsTradeOffersId}
                      aria-describedby={acceptsTradeOffersDescriptionId}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            </SettingsSection>
          )}
        </SettingsSections>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-1.5 border-t bg-background/80 px-4 py-2.5 backdrop-blur-2xl md:-mx-3 md:px-3">
        <Button type="button" variant="outline" onClick={() => navigate(SHOP_CATALOGS_PATH)}>
          {tCommon("actions.cancel")}
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
          {catalog ? t("shopCatalogs.save") : t("shopCatalogs.create")}
        </Button>
      </div>
      <UnsavedChangesGuard
        isDirty={isDirty && !leavePath}
        onDiscard={() => form.reset(savedValues)}
      />
    </form>
  );
}

export function ShopCatalogEditorPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const { [SHOP_CATALOG_GUID_PARAM]: catalogGuid } = useParams();
  const { catalogs, canManage, isLocked, isLoading, isError, refetch, create, update, resetLink } =
    useShopCatalogs();
  const navigate = useNavigate();
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const isNew = !catalogGuid;
  const catalog = catalogs.find((candidate) => candidate.guid === catalogGuid) ?? null;
  const title = isNew ? t("shopCatalogs.addTitle") : (catalog?.name ?? t("shopCatalogs.columns.catalog"));
  const description = catalog
    ? shopCatalogSourceSummary(catalog) || t("shopCatalogs.noLiveSources")
    : isNew
      ? t("shopCatalogs.description")
      : undefined;
  const actions = catalog && (
    <ShopCatalogActions
      catalog={catalog}
      isLocked={isLocked}
      isEditing
      onShowLink={() => setIsLinkOpen(true)}
      onDeleted={() => navigate(SHOP_CATALOGS_PATH)}
    />
  );

  const content = access?.isLocked ? (
    <BusinessUpgradeCallout />
  ) : access && !canManage ? (
    <Callout variant="info">{t("shopCatalogs.managersOnly")}</Callout>
  ) : isError ? (
    <LoadErrorCallout message={t("shopCatalogs.loadFailed")} onRetry={() => void refetch()} />
  ) : !access || isLoading ? (
    <SettingsSectionsSkeleton sections={SHOP_CATALOG_EDITOR_SKELETON_SECTIONS} />
  ) : !isNew && !catalog ? (
    <EmptyState icon={IconBuildingStore} title={t("shopCatalogs.editor.notFound")} />
  ) : (
    <ShopCatalogEditorForm
      catalog={catalog}
      isSaving={create.isPending || update.isPending}
      onSubmit={(input, onSaved) => {
        if (catalog) {
          update.mutate({ guid: catalog.guid, input }, { onSuccess: () => onSaved(catalog.guid) });
        } else {
          create.mutate(input, { onSuccess: (created) => onSaved(created.guid) });
        }
      }}
    />
  );

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader
          title={title}
          subtitle={description}
          subtitleLeading={catalog && <ShopCatalogBadges catalog={catalog} />}
          backTo={SHOP_CATALOGS_PATH}
          actions={actions}
        />
      ) : (
        <PageHeader
          title={title}
          titleAccessory={catalog && <ShopCatalogBadges catalog={catalog} />}
          description={description}
          backTo={SHOP_CATALOGS_PATH}
          backLabel={t("views.catalogs")}
          actions={actions}
          spansFullWidth
        />
      )}
      <div className="flex w-full flex-1 flex-col gap-4 p-4 md:gap-2 md:px-3 md:py-2">{content}</div>
      <ShopCatalogLinkDialog
        catalog={isLinkOpen ? catalog : null}
        onOpenChange={setIsLinkOpen}
        isResetting={resetLink.isPending}
        onResetLink={(target) => resetLink.mutate(target.guid)}
      />
    </div>
  );
}
