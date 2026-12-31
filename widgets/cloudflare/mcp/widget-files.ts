import { registerBundledFiles } from '@frontmcp/sdk';
import widgets from 'virtual:compiled-widgets';

registerBundledFiles({ root: '/app', widgets, skillFiles: {}, skillLinks: {} });
