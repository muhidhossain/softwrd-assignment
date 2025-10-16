'use client';

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from 'react';
import OLMap from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import { Style, Icon } from 'ol/style';
import { fromLonLat } from 'ol/proj';
import OSM from 'ol/source/OSM';
import { Zoom } from 'ol/control';
import { propertyData, PropertyData } from '@/data/propertyData';
import {
  Popover,
  Button,
  RadioGroup,
  Flex,
  Text,
  Box,
  Card,
} from '@radix-ui/themes';
import { MixerHorizontalIcon, Cross2Icon } from '@radix-ui/react-icons';

type MarketStateFilter = 'all' | 'sold' | 'pending';
type UnitTypeFilter = 'all' | 'apartment' | 'building';

interface FilterState {
  marketState: MarketStateFilter;
  unitType: UnitTypeFilter;
}

// Cache for SVG icons to avoid recreating them
const iconCache = new Map<string, string>();

const createSVGIcon = (
  color: string,
  shape: 'circle' | 'square' = 'circle'
) => {
  const cacheKey = `${color}-${shape}`;

  // Return cached icon if it exists
  if (iconCache.has(cacheKey)) {
    return iconCache.get(cacheKey);
  }

  const svg =
    shape === 'circle'
      ? `<svg width="32" height="40" xmlns="http://www.w3.org/2000/svg">
         <defs>
           <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
             <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
             <feOffset dx="0" dy="2" result="offsetblur"/>
             <feComponentTransfer>
               <feFuncA type="linear" slope="0.3"/>
             </feComponentTransfer>
             <feMerge>
               <feMergeNode/>
               <feMergeNode in="SourceGraphic"/>
             </feMerge>
           </filter>
         </defs>
         <path d="M16 2 C9 2 4 7 4 14 C4 20 16 36 16 36 S28 20 28 14 C28 7 23 2 16 2 Z" 
               fill="${color}" stroke="#fff" stroke-width="2.5" filter="url(#shadow)"/>
         <circle cx="16" cy="14" r="5" fill="#fff" opacity="0.9"/>
       </svg>`
      : `<svg width="32" height="40" xmlns="http://www.w3.org/2000/svg">
         <defs>
           <filter id="shadow-square" x="-50%" y="-50%" width="200%" height="200%">
             <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
             <feOffset dx="0" dy="2" result="offsetblur"/>
             <feComponentTransfer>
               <feFuncA type="linear" slope="0.3"/>
             </feComponentTransfer>
             <feMerge>
               <feMergeNode/>
               <feMergeNode in="SourceGraphic"/>
             </feMerge>
           </filter>
         </defs>
         <path d="M16 2 C9 2 4 7 4 14 C4 20 16 36 16 36 S28 20 28 14 C28 7 23 2 16 2 Z" 
               fill="${color}" stroke="#fff" stroke-width="2.5" filter="url(#shadow-square)"/>
         <rect x="11" y="9" width="10" height="10" rx="1" fill="#fff" opacity="0.9"/>
       </svg>`;

  const iconUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  iconCache.set(cacheKey, iconUrl);
  return iconUrl;
};

// Cache for icon styles to avoid recreating them
const styleCache = new Map<string, Style>();

const getIconStyle = (marketState: string): Style => {
  const cacheKey = marketState;

  if (styleCache.has(cacheKey)) {
    return styleCache.get(cacheKey)!;
  }

  const iconColor = marketState === 'sold' ? '#22c55e' : '#f59e0b';
  const shape = marketState === 'sold' ? 'circle' : 'square';

  const style = new Style({
    image: new Icon({
      src: createSVGIcon(iconColor, shape),
      scale: 1,
      anchor: [0.5, 1],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction',
    }),
  });

  styleCache.set(cacheKey, style);
  return style;
};

const OpenLayersMap: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<OLMap | null>(null);
  const vectorLayerRef = useRef<VectorLayer<VectorSource> | null>(null);

  const [filters, setFilters] = useState<FilterState>({
    marketState: 'all',
    unitType: 'all',
  });

  const [selectedProperty, setSelectedProperty] = useState<PropertyData | null>(
    null
  );

  // Memoize filtered data to avoid recalculating on every render
  const filteredData = useMemo(() => {
    return propertyData.filter((property) => {
      const marketStateMatch =
        filters.marketState === 'all' ||
        property.marketStates.includes(filters.marketState);

      const unitTypeMatch =
        filters.unitType === 'all' || property.unitType === filters.unitType;

      return marketStateMatch && unitTypeMatch;
    });
  }, [filters.marketState, filters.unitType]);

  const updateMapMarkers = useCallback(() => {
    if (!vectorLayerRef.current) return;

    const vectorSource = new VectorSource();

    filteredData.forEach((property) => {
      const feature = new Feature({
        geometry: new Point(
          fromLonLat([property.coordinatesLng, property.coordinatesLat])
        ),
        property: property,
      });

      const marketState = property.marketStates[0] || 'sold';
      feature.setStyle(getIconStyle(marketState));

      vectorSource.addFeature(feature);
    });

    vectorLayerRef.current.setSource(vectorSource);
  }, [filteredData]);

  useEffect(() => {
    updateMapMarkers();
  }, [updateMapMarkers]);

  useEffect(() => {
    if (mapRef.current && !mapInstance.current) {
      const vectorSource = new VectorSource();

      propertyData.forEach((property) => {
        const feature = new Feature({
          geometry: new Point(
            fromLonLat([property.coordinatesLng, property.coordinatesLat])
          ),
          property: property,
        });

        const marketState = property.marketStates[0] || 'sold';
        feature.setStyle(getIconStyle(marketState));

        vectorSource.addFeature(feature);
      });

      const vectorLayer = new VectorLayer({
        source: vectorSource,
      });

      vectorLayerRef.current = vectorLayer;

      const osloCenter = fromLonLat([10.7522, 59.9139]);

      mapInstance.current = new OLMap({
        target: mapRef.current,
        layers: [
          new TileLayer({
            source: new OSM(),
          }),
          vectorLayer,
        ],
        view: new View({
          center: osloCenter,
          zoom: 12,
          projection: 'EPSG:3857',
        }),
        controls: [
          new Zoom({
            className: 'ol-zoom ol-zoom-top-right',
          }),
        ],
      });

      // Optimize event handlers
      const handlePointerMove = (event: unknown) => {
        const evt = event as { pixel: [number, number] };
        const hit = mapInstance.current?.hasFeatureAtPixel(evt.pixel);
        if (mapRef.current) {
          mapRef.current.style.cursor = hit ? 'pointer' : '';
        }
      };

      const handleClick = (event: unknown) => {
        const evt = event as { pixel: [number, number] };
        const features = mapInstance.current?.getFeaturesAtPixel(evt.pixel);
        if (features && features.length > 0) {
          const feature = features[0];
          const property = feature.get('property') as PropertyData;
          setSelectedProperty(property);
        } else {
          setSelectedProperty(null);
        }
      };

      mapInstance.current.on('pointermove', handlePointerMove);
      mapInstance.current.on('click', handleClick);
    }

    return () => {
      mapInstance.current?.setTarget(undefined);
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mapRef}
        style={{ width: '100%', height: '100%', minHeight: 0 }}
        className="ol-map-container"
      />

      {selectedProperty && (
        <div className="absolute top-4 left-4 z-20">
          <Card
            style={{
              minWidth: '280px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            }}
          >
            <Flex direction="column" gap="2">
              <Flex justify="between" align="center">
                <Text size="2" weight="bold" style={{ color: '#666' }}>
                  Property Address
                </Text>
                <Button
                  variant="ghost"
                  size="1"
                  onClick={() => setSelectedProperty(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <Cross2Icon />
                </Button>
              </Flex>
              <Box>
                <Text size="3" weight="bold" as="div">
                  {selectedProperty.streetNumber} -{' '}
                  {selectedProperty.streetName}, {selectedProperty.postalCode},{' '}
                  {selectedProperty.municipalityName}
                </Text>
                <Text
                  size="2"
                  as="div"
                  style={{ color: '#888', marginTop: '4px' }}
                ></Text>
              </Box>
            </Flex>
          </Card>
        </div>
      )}

      <div className="absolute top-2 right-2 z-10">
        <Popover.Root>
          <Popover.Trigger>
            <Button
              variant="soft"
              size="2"
              style={{ backgroundColor: 'white' }}
            >
              <MixerHorizontalIcon />
              Filter
            </Button>
          </Popover.Trigger>

          <Popover.Content size="2" style={{ width: '280px' }}>
            <Flex direction="column" gap="4">
              <Box>
                <Text size="2" weight="bold" mb="2" as="div">
                  Market State
                </Text>
                <RadioGroup.Root
                  value={filters.marketState}
                  onValueChange={(value) =>
                    setFilters({
                      ...filters,
                      marketState: value as MarketStateFilter,
                    })
                  }
                >
                  <Flex direction="column" gap="2">
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="all" />
                        All
                      </Flex>
                    </Text>
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="sold" />
                        Sold
                      </Flex>
                    </Text>
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="pending" />
                        Pending
                      </Flex>
                    </Text>
                  </Flex>
                </RadioGroup.Root>
              </Box>

              <Box>
                <Text size="2" weight="bold" mb="2" as="div">
                  Unit Type
                </Text>
                <RadioGroup.Root
                  value={filters.unitType}
                  onValueChange={(value) =>
                    setFilters({
                      ...filters,
                      unitType: value as UnitTypeFilter,
                    })
                  }
                >
                  <Flex direction="column" gap="2">
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="all" />
                        All
                      </Flex>
                    </Text>
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="apartment" />
                        Apartment
                      </Flex>
                    </Text>
                    <Text as="label" size="2">
                      <Flex gap="2" align="center">
                        <RadioGroup.Item value="building" />
                        Building
                      </Flex>
                    </Text>
                  </Flex>
                </RadioGroup.Root>
              </Box>
            </Flex>
          </Popover.Content>
        </Popover.Root>
      </div>
    </div>
  );
};

export default OpenLayersMap;
