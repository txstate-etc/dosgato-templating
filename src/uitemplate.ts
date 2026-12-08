import type { ComponentData, DataData, PageData, DataRecord } from './component.js'

// extremely brief version of the IconifyIcon definition so we don't have to import
// the whole library, may need to keep this in sync with @iconify/svelte (currently 3.0.0)
interface IconifyIcon {
  body: string
  rotate?: number
  hFlip?: boolean
  vFlip?: boolean
  left?: number
  top?: number
  width?: number
  height?: number
}

// We're extending IconifyIcon here so that templates can provide a raw SVG
// instead of an IconifyIcon by puting the SVG contents into `body` and
// setting `raw` true.
export interface IconOrSVG extends IconifyIcon {
  raw?: true
}

export interface UITemplateBase {
  templateKey: string

  /**
   * A svelte component that expects to be inside a @dosgato/dialog Form component
   *
   * This dialog will be how editors interact with your component and edit its data. If you
   * do not provide a dialog, it will be assumed that this template has no data and it will be
   * inserted into the page without further user interaction.
   *
   * Several props are delivered to the svelte component that may be important for you:
   *
   * - creating: boolean, true when creating component for the first time, false when editing
   * - data: ComponentData, the current data on the page, should not be mutated during editing,
   *   undefined when creating
   * - page: DialogPageProp, the current page so that you can reference the full page data or
   *   make a further graphql query based on its id/path. Page dialogs receive it when editing
   *   page properties but not when creating a new page. Data dialogs do not receive this prop
   * - templateProperties: the template properties for the current page template, so you can make
   *   things like color pickers that visually match the colors of the current page template.
   *   Data dialogs do not receive this.
   * - environmentConfig: base URLs in case you need to generate a link to the API or something
   *
   * In addition to the props, you may import the `dialogQuery` function (see below) to send
   * requests to the API, and the `dialogLog` function to log user interaction events.
   *
   * Note that there is one case where a component with a dialog is created without the
   * dialog being shown: when it is created from a Customize Bar in an area rendered with
   * `defaultContentHasAreas`. See the comment on that option in RenderAreaOpts for what
   * data the component will have.
   */
  dialog?: new (...args: any[]) => any

  /**
   * Sometimes it's useful for a component to have a stable but random identifier for use
   * during render. For instance, to set the id on an HTML element for reference by other
   * components or code.
   *
   * If your component has a dialog, dosgato-dialog has a `<FieldIdentifier>` component for this;
   * it's invisible but either creates or maintains a random string.
   *
   * If your component has no dialog but still needs an identifier, you can name a property
   * here and dosgato-admin will generate one for you upon creation.
   *
   * For example, `randomId: 'id'` means your component data will look like `{ id: 'cym87regpk' }`
   *
   * This is also used, even when your component has a dialog, if your component is created
   * from a Customize Bar in an area rendered with `defaultContentHasAreas` (see RenderAreaOpts).
   * In that case the component is created without showing its dialog, so `<FieldIdentifier>`
   * never gets the chance to generate an identifier, and none of the dialog's `defaultValue`s
   * are applied. Name the same property here that your `<FieldIdentifier>` uses.
   */
  randomId?: string

  /**
   * if present this SVG will be used when presenting users with
   * an array of choices of templates to create. Ideally it should look
   * a lot like the template will look on a webpage. It will be presented
   * about 1-2 inches wide
   */
  preview?: IconOrSVG

  /**
   * if present this icon will be used to represent the template in various
   * UI contexts. It will be presented about 3mm wide. Falls back to the
   * preview image.
   */
  icon?: IconOrSVG
}

export interface UITemplate extends UITemplateBase {
  /**
   * Sometimes when you create a component that has areas, you want to automatically fill
   * one or more areas with some default introductory content.
   *
   * You can place that introductory content here and it will be automatically placed into
   * components with this template upon creation (and never again).
   *
   * Whatever you put here will be added beneath the component's `areas` property, so it would
   * be structured like:
   * {
   *   someArea: [componentData1, componentData2],
   *   anotherArea: [componentData3]
   * }
   */
  defaultContent?: Record<string, ComponentData[]> | ((data: ComponentData) => Record<string, ComponentData[]>)

  /**
   * Add buttons to the page bar in the page editing UI when editing pages with this
   * template. Only applies to page templates.
   *
   * When clicked, the button will send a message to the page iframe. The message content
   * will contain the label, like this:
   *
   * { action: 'pagebar', label: 'yourlabel' }
   *
   * There should be code, generated by this template, that listens for such a message and
   * takes your desired action.
   */
  pageBarButtons?: {
    icon?: IconOrSVG
    label: string
    /**
     * Set true if the button should only appear as an icon. `label` is still required for
     * screen reader support.
     */
    hideLabel?: boolean
    /**
     * In case the button is irrelevant for certain pages, you may provide a function
     * that uses the page data and path to decide whether to show the button.
     */
    shouldAppear?: (data: PageData, path: string) => boolean
  }[]

  /**
   * Customize the device preview dropdown. Only applies to page templates. Default is to show
   * Mobile and Desktop in preview mode only.
   */
  devicePreview?: {
    /**
     * Set this to an object to customize the sizes available on the preview device dropdown.
     * Leave width undefined to use all available space. The first entry marked default will be
     * active on first page load. If none are default, the largest is default.
     * Example: [{ label: 'Mobile', width: 400 }, { label: 'Desktop', default: true }]
     */
    sizes?: { label: string, width?: number, default?: boolean }[]
    /**
     * If your template is heavily mobile focused, you may want editors to have the device
     * dropdown while editing, in addition to previewing. Set this true to enable that.
     */
    showWhileEditing?: boolean
  }
}

export interface ExtraDataColumn {
  /**
       * A title for the column in header row.
       */
  title: string
  /**
   * If given a string, will be treated as a dot-separated path within DataData and
   * the content at that path will be html-encoded and placed inside the field.
   *
   * If given a function, the result of the function will be placed inside the field
   * without html-encoding, so that you can write your own HTML. Do the encoding yourself.
   */
  get: string | ((data: DataData) => string)
  /**
   * An icon for the cell in all regular rows (not the header).
   */
  icon?: (data: DataData) => IconOrSVG | undefined
  /**
   * Set a fixed width for this column
   *
   * For example, "50px", "12em", or "10vw"
   */
  fixed?: string
  /**
   * Set a dynamic width for this column as a ratio of the name column
   *
   * For example, 0.5 = half the name column, 2 = double the name column
   */
  grow?: number
}

export interface UITemplateData extends UITemplateBase {
  /**
   * Add extra columns between name and published status.
   *
   * Without configuration, only data entry name, published status, and modified info
   * is shown in the list view.
   */
  columns?: ExtraDataColumn[]

  /**
   * It may be preferred to show the computeName source (e.g. title) instead of
   * showing the computed name itself in the leftmost column of the data tree.
   *
   * Provide this option to control the name column. Everything is optional in
   * case, for example, you only want to control the icon.
   */
  nameColumn?: {
    title?: string
    icon?: (data: DataData) => IconOrSVG | undefined
    get?: string | ((data: DataData) => string)
  }

  /**
   * Defines the responsive behavior of the list view, given a tree width. Should return an array with the titles of the extra columns that
   * should be shown at the given tree width, or an empty array if none should be shown. The behavior of the default columns is handled by the admin interface.
   */
  responsiveDataColumns?: (treeWidth: number) => string[]
}

/**
 * This is a type for the data that will be passed to dialog Svelte components as
 * the `page` prop. Page template dialogs receive it when editing page properties, but
 * NOT when creating a new page. Data template dialogs never receive it.
 */
export interface DialogPageProp {
  id: string
  path: string
  data: PageData
  /** the last segment of the page's path */
  name: string
  /** how the editor titled the page, may be empty - use `fallbackTitle` to guarantee a value */
  title?: string
  /** the page title, or a title generated from the page name if the editor did not enter one */
  fallbackTitle: string
  site: {
    id: string
    name: string
  }
  pagetree: {
    id: string
    type: string
  }
}

/**
 * A function you may use in your dialogs to make an authenticated graphql request to the DosGato
 * API.
 */
export async function dialogQuery<T = any> (query: string, variables?: any) {
  return await ((window as any).api.query(query, variables) as Promise<T>)
}

/**
 * A function you may use in your dialogs to log a user interaction event. The admin UI fills
 * in `screen` with the current route and sends the event to your `uiInteractionsLogger` (see
 * UIConfig), along with a trace id that ties it to the API requests made since the previous
 * event.
 *
 * Use an `eventType` that identifies your dialog, e.g. 'TextImageDialog', so these events
 * are easy to tell apart from the admin UI's own.
 */
export function dialogLog (event: Omit<UserEvent, 'screen'>) {
  (window as any).uiLog?.log(event)
}

export interface TracingEnvironment {
  tracingServer: string
}

export interface TracingInterface {
  init?: (env: TracingEnvironment) => void
  startTransaction?: (name: string, details: any, env?: TracingEnvironment) => void
  endTransaction?: (name: string, details: any, env?: TracingEnvironment) => void
  event?: (name: string, details: any, env?: TracingEnvironment) => void
}

/** Common model for user interaction events in DosGato, designed to capture contextually
 * important properties for analytics and metrics logging and create enough shared structure
 * to make it easy to generate meaningful reports and insights. */
export interface UserEvent {
  /**
   * The sveltekit route the user is navigated to when the event is triggered. This should
   * always be a sveltekit route with the param abstracted out. additionalProperties might have
   * a full path to the page being acted on.
   * @example '/pages', '/pages/[id]'
   */
  screen: string

  /**
   * An identifier for the log statement in the code. This should be human readable
   * but also help developers find the log statement in the codebase.
   *
   * @example 'ActionPanel', 'PageEditor', 'ComponentDialog'
   */
  eventType: string

  /**
   * The specific action the user took. If you are logging a button click, it's probably the
   * button label. If you are logging a page view, whether it's a first page view or a CSR navigation.
   * If you're logging a modal, 'Open', 'Success', 'Failed', 'Cancel', etc.
   * @example 'Add Page', 'Edit Page', 'Preview', 'Cancel Preview' */
  action: string

  /**
   * The target of the action reported in the `action` property.
   *
   * Each component that logs an event should consider the best value to place here. It's best
   * if it's human-readable (avoid numeric and UUIDs) and consistent enough to use in lots of different
   * reports. In DosGato, we try to record the path to the page, asset, or data item being manipulated,
   * even if the action is more fine-grained, like adding a component to a specific area. This allows us
   * to make reports about pages being edited regardless of the type of edit. We can store the path to the
   * area or component being edited in `additionalProperties`.
   *
   * For example: When moving a page, the path of the page being moved. When moving many pages, the
   * path of the page being moved into.
   * @example '/site3-sandbox/about'
   * */
  target?: string

  /**
   * Additional data points specific to a particular event type's context. These should
   * be significant enough to understanding the event to merit adding additional columns
   * in tools like elastic-search.
   *
   * @warning This is NOT a catch-all property. It should be used for metrics an analytics
   * report would be likely to filter or group by. Every new property name likely forces the
   * analytics database to add a new column that is null for every event that doesn't use it.
   * @example { path: 'areas.main' } // when adding a component, the area we're adding to
   */
  additionalProperties?: Record<string, string | undefined>

  /**
   * In some cases `screen` may be too ambiguous to understand where the user was. For instance,
   * a screen might have tabs at the top of the page that switch between very different functionalities
   * without changing the sveltekit route. Or a dashboard might have multiple independent widgets and
   * we'd like to know which they were interacting with.
   *
   * This property can be used in those situations to disambiguate. Use it when the deprecated
   * `{ screen: '/pages/[id]#tab1' }` format would have made sense pre-deprecation.
   */
  section?: string
}

interface AssetMetaDisplay {
  component: UITemplate['dialog']
  title: string
}

/**
 * A type for the config object that should be exported from a CMS instance's admin/local/index.js
 * to configure how that instance should work.
 */
export interface UIConfig {
  templates: UITemplate[]
  login: {
    /**
     * What to do when we get a 401 from the API. Generally we'll want to redirect
     * to our SSO login page. Since we use sveltekit we redirect by throwing:
     * `throw redirect(302, 'https://my.sso.org/login')`
     */
    handleUnauthorized: (environmentConfig: any) => void
    /**
     * When our SSO finishes and redirects the user back to us, we need to extract the token so
     * that we can save it in session storage.
     *
     * Many SSO services don't provide a token your API/render services can permanently accept. In that
     * case you need to create a login endpoint on the API or render service that can generate a token
     * your API and render service will accept and then redirect back to /.admin where this function can
     * retrieve the token.
     *
     * If this function is left undefined, we'll assume that you want cookies instead and don't want
     * to use sessionStorage. Note that BOTH the API and render services need to be sent the cookie,
     * so you need to redirect through them both to get the cookie created before finally redirecting
     * back to /.admin
     */
    getToken?: (info: { url: URL }) => string | undefined
    /**
     * If your SSO requires a single return URL, you may need to do more work to return the user to
     * where they were before they got a 401 that triggered a login. Maybe your SSO provides a passthrough
     * parameter for you to use; otherwise you can set the return url in sessionStorage or a cookie.
     *
     * Whatever strategy you pick, it begins in handleUnauthorized. You'll save your current location in that
     * function (by whatever means you choose), and then after the user has been redirected around a bit, you'll
     * read what you saved in this function and return the URL. dosgato-admin will redirect for you.
     */
    getRedirect?: (info: { url: URL }) => string | undefined
    /**
     * If you do not provide a logout function, we will simply destroy the token in sessionStorage and
     * refresh the page, which should trigger a 401 from the API, which should in turn trigger a redirect
     * to the login page.
     *
     * If you use cookies or if your SSO provider uses cookies and would immediately log the user back in,
     * then you need to visit a logout endpoint instead of refreshing.
     *
     * Since we use sveltekit, you trigger navigation with `goto('https://my.sso.org/logout')`
     */
    logout?: (environmentConfig: any, token: string) => void
  }
  /**
   * Optional CMS logo to be placed in the top left of the admin UI. Function can be used if the logo depends
   * on the environment.
   */
  logo?: IconOrSVG | ((environmentConfig: any) => IconOrSVG | undefined) | undefined
  /**
   * Optional favicon. Function can be used if the favicon depends on the environment.
   */
  favicon?: string | ((environmentConfig: any) => string) | undefined
  /**
   * Optional function to determine whether the admin UI is running in a non-PROD environment
   * like QUAL or DEV or STAGING or whatever identifier you want to use.
   *
   * The string you return will be visually represented in the UI so that editors are clear about
   * which environment they are working in.
   */
  environmentTitle?: (environmentConfig: any) => string | undefined
  /**
   * Optional function to determine whether the admin UI is running in a non-PROD environment
   * like QUAL or DEV or STAGING using a distinctive background color for the top navigation area.
   *
   * Lighter colors work best if used in conjunction with the environmentTitle function and to maintain
   * sufficient contrast with the text and icons.
   */
  environmentBackgroundColor?: (environmentConfig: any) => string | undefined
  /**
   * Page title for the `<head>`
   */
  title?: string
  /**
   * If you would like to collect more information about assets from editors, you may provide a dialog
   * here. The data collected will be available when you retrieve assets.
   */
  assetMeta?: {
    dialog: UITemplate['dialog']

    /**
     * If you provide an assetMeta.dialog to collect extra details about each asset, you'll probably want to
     * display those details on the asset detail screen. Provide this function to return a map of detail
     * keys and values to be displayed alongside the other vitals like asset name, size, type, etc. Insertion
     * order will be maintained.
     */
    details?: (data: any) => Record<string, string>

    /**
     * If you provide an assetMeta.dialog to collect extra details about each asset, you may want to use
     * assetMeta.details to show some of it, and/or you may want your own box on the detail page to do something
     * cool and custom. Provide a svelte component here and it will be passed the asset object with all of
     * its metadata so that you can draw whatever you like. Your content will be placed inside a box titled
     * with the title property.
     *
     * Provide an array to be given multiple boxes.
     */
    display?: AssetMetaDisplay | AssetMetaDisplay[]
  }

  trainings?: {
    noEdit?: boolean
    hide?: boolean
  }

  tracing?: TracingInterface

  /** Links that appear in the profile menu in the upper right corner of the editing environment. A logout
   * menu is automatically added.
   */
  profileMenuLinks?: {
    label: string
    url: string
    icon?: IconOrSVG
  }[]

  /** Optional links for the dashboard site detail page links.
 * If a URL is not provided, its corresponding link will be not be shown. */
  dashboardActions?: {
    /**
     * URL for updating the owner and/or managers for a site.
     *
     * DosGato assumes that site governance is managed by centralized administrators. Site
     * owners and managers would need to contact that team via a support channel to request a
     * change.
     *
     * Use this URL to expose that support channel directly in our Dashboard UI.
     *
     * If we move that request process inside the DosGato UI in the future, this setting will
     * override that functionality and ensure users continue to contact your support through
     * your desired channel.
     */
    updateWebsiteManagementUrl?: string
    /**
     * URL for requesting that a site be decommissioned.
     *
     * See the comment for updateWebsiteManagementUrl, this is the same concept.
     */
    requestSiteDecommissionUrl?: string
    /** Generic URL for contacting your local support organization. */
    contactSupportUrl?: string
    /**
     * URL for an informational web page defining access levels for an audience of site
     * owners and managers.
     */
    defineAccessLevelUrl?: string
    /**
     * URL for an informational web page defining roles for an audience of site owners
     * and managers.
     */
    defineRolesUrl?: string
    /**
     * URL for an informational web page defining the pagetree for an audience of site
     * owners and managers.
     */
    definePagetreeUrl?: string
  }

  /** Non-Awaited async call for logging interface interactions if defined.
   * Useful for defining how to log form submissions, interaction clicks, page edits, or state
   * changes of different interfaces. Can be directed to separate endpoint for APM logging as
   * long as that POST is also non-awaited. */
  uiInteractionsLogger?: (info: UserEvent, environmentConfig: any) => void
}
