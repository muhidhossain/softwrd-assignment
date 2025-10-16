'use client';

import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { TextField, Flex, Popover, Box, Text } from '@radix-ui/themes';
import { useState, useEffect, useRef } from 'react';
import { propertyData, PropertyData } from '@/data/propertyData';

export default function Navbar() {
  const [searchInput, setSearchInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [filteredResults, setFilteredResults] = useState<PropertyData[]>([]);
  const textFieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchInput.length >= 3) {
      const results = propertyData.filter((property) =>
        property.streetName.toLowerCase().includes(searchInput.toLowerCase())
      );
      setFilteredResults(results);
      setIsOpen(true);
    } else {
      setFilteredResults([]);
      setIsOpen(false);
    }
  }, [searchInput]);

  useEffect(() => {
    if (isOpen && textFieldRef.current) {
      const input = textFieldRef.current.querySelector('input');
      if (input) {
        input.focus();
      }
    }
  }, [isOpen]);

  const formatAddress = (property: PropertyData) => {
    const streetLetter = property.streetLetter ? property.streetLetter : '';
    return `${property.streetNumber}${streetLetter} - ${property.streetName}, ${property.postalCode}, ${property.municipalityName}`;
  };

  const formatMarketStates = (marketStates: string[]) => {
    return marketStates.join(', ');
  };

  return (
    <nav className="w-full bg-white shadow-sm border-b border-gray-200">
      <div className="py-4 px-4 w-full">
        <Flex justify="start" align="center">
          <div className="w-full max-w-md relative">
            <Popover.Root open={isOpen}>
              <Popover.Trigger>
                <div ref={textFieldRef}>
                  <TextField.Root
                    placeholder="Search by street name"
                    size="3"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onFocus={() => {
                      if (searchInput.length >= 3) {
                        setIsOpen(true);
                      }
                    }}
                  >
                    <TextField.Slot>
                      <MagnifyingGlassIcon height="16" width="16" />
                    </TextField.Slot>
                  </TextField.Root>
                </div>
              </Popover.Trigger>

              <Popover.Content
                side="bottom"
                align="start"
                style={{ width: 'var(--radix-popover-trigger-width)' }}
                className="max-h-96 overflow-y-auto"
                onPointerDownOutside={() => setIsOpen(false)}
                onEscapeKeyDown={() => setIsOpen(false)}
                onOpenAutoFocus={(e) => {
                  e.preventDefault();
                  const input = textFieldRef.current?.querySelector('input');
                  if (input) {
                    input.focus();
                  }
                }}
              >
                {filteredResults.length > 0 ? (
                  <div className="space-y-1">
                    {filteredResults.map((property) => (
                      <Box
                        key={property.hash}
                        className="p-3 hover:bg-gray-100 rounded cursor-pointer transition-colors"
                      >
                        <Text size="2" weight="medium" className="block">
                          {formatAddress(property)}
                        </Text>
                        <Text size="1" className="text-gray-600 block mt-1">
                          Market Status:{' '}
                          {formatMarketStates(property.marketStates)}
                        </Text>
                      </Box>
                    ))}
                  </div>
                ) : (
                  <Box className="p-8 text-center">
                    <Text size="2" className="text-gray-500">
                      No results found
                    </Text>
                  </Box>
                )}
              </Popover.Content>
            </Popover.Root>
          </div>
        </Flex>
      </div>
    </nav>
  );
}
