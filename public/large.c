/**
 * @file tm4c123_voltmeter_lcd.c
 * @brief Digital Voltmeter using TM4C123G ADC and 16x2 LCD.
 *
 * This program reads an analog voltage from a potentiometer connected to PD3 (AIN4),
 * converts the value to millivolts (0-3300 mV), and displays it on a 16x2
 * character LCD. The LCD is controlled via a 74HC595 shift register to save GPIO pins.
 *
 * @note The bit-reversal logic in LCD_putc and LCD_command is specific to the
 * user's custom wiring between the shift register and the LCD module and has been preserved.
 *
 * Hardware Connections:
 * --------------------
 * Potentiometer:
 * - Wiper Pin -> TM4C123G Pin PD3 (AIN4)
 * - One side -> 3.3V
 * - Other side-> GND
 *
 * 74HC595 Shift Register to TM4C123G:
 * - DS (Serial Data) -> PE2
 * - SHCP (Shift Clock) -> PE3
 * - STCP (Latch Clock) -> PA5
 *
 * 74HC595 Shift Register to LCD:
 * - See your custom wiring schematic. This code assumes a specific
 * mapping handled by the bit-reversal logic.
 */

#include <stdint.h>
#include <stdbool.h>
#include <stdio.h> // For sprintf
#include "inc/tm4c123gh6pm.h"
#include "driverlib/sysctl.h"

// --- Pin Definitions for Shift Register ---
#define SDAT (1U << 2) // Port E, Pin 2: Serial Data
#define SCLK (1U << 3) // Port E, Pin 3: Shift Clock
#define LATCH (1U << 5) // Port A, Pin 5: Latch Clock

// --- LCD Command Macros ---
#define LCD_clear() LCD_command(0x01) /* Clear display LCD */
#define LCD_origin() LCD_command(0x02) /* Set to origin LCD */
#define LCD_row1() LCD_command(0x80) /* Begin at Line 1 */
#define LCD_row2() LCD_command(0xC0) /* Begin at Line 2 */

// --- Function Prototypes ---
void Port_Init(void);
void ADC_Init(void);
uint16_t ADC_Read(void);
void LCD_Init(void);
void LCD_command(uint8_t command);
void LCD_putc(uint8_t ascii);
void LCD_puts(char *lcd_string);
void shift_out(uint8_t str);


int main(void) {
    volatile uint16_t adc_result;
    volatile int millivolts;
    char display_buffer[17]; // 16 characters + null terminator

    // Use DriverLib to set the system clock to 50 MHz
    SysCtlClockSet(SYSCTL_SYSDIV_4 | SYSCTL_USE_PLL | SYSCTL_XTAL_16MHZ | SYSCTL_OSC_MAIN);

    // Initialize GPIO Ports and ADC
    Port_Init();
    ADC_Init();
    LCD_Init();

    // Initial message on LCD
    LCD_clear();
    LCD_row1();
    LCD_puts("Digital Voltmeter");

    while (1) {
        // 1. Read the raw ADC value
        adc_result = ADC_Read();

        // 2. Convert the raw value (0-4095) to millivolts (0-3300)
        millivolts = (adc_result * 3300) / 4095;

        // 3. Format the result into a string
        // %04d ensures the number is always 4 digits, with leading zeros
        sprintf(display_buffer, "Voltage: %04d mV", millivolts);

        // 4. Position the cursor and display the string
        LCD_row2();
        LCD_puts(display_buffer);

        // 5. Wait before the next reading
        SysCtlDelay(SysCtlClockGet() / 6); // Delay for ~500ms
    }
}

/**
 * @brief Initializes GPIO ports for ADC and LCD shift register.
 */
void Port_Init(void) {
    // Enable clocks for GPIO Ports A, D, and E
    SYSCTL_RCGCGPIO_R |= (1U << 0) | (1U << 3) | (1U << 4);

    // --- GPIO for ADC (PD3) ---
    GPIO_PORTD_AFSEL_R |= (1U << 3); // Enable alternate function on PD3
    GPIO_PORTD_DEN_R &= ~(1U << 3); // Disable digital I/O on PD3
    GPIO_PORTD_AMSEL_R |= (1U << 3); // Enable analog functionality on PD3

    // --- GPIO for Shift Register (PE2, PE3, PA5) ---
    GPIO_PORTE_DIR_R |= (SDAT | SCLK); // PE2, PE3 are outputs
    GPIO_PORTE_DEN_R |= (SDAT | SCLK); // Enable digital function
    GPIO_PORTA_DIR_R |= LATCH; // PA5 is an output
    GPIO_PORTA_DEN_R |= LATCH; // Enable digital function
}

/**
 * @brief Initializes ADC0 Sequencer 3 for single-sample conversion on AIN4 (PD3).
 */
void ADC_Init(void) {
    SYSCTL_RCGCADC_R |= (1U << 0); // Enable clock for ADC0
    
    // Wait for the ADC module to be ready
    while((SYSCTL_PRADC_R & (1U << 0)) == 0) {};

    ADC0_ACTSS_R &= ~(1U << 3); // Disable Sequencer 3 during configuration
    ADC0_EMUX_R &= ~0xF000; // Set trigger to software start
    ADC0_SSMUX3_R = 4; // Set input to AIN4 (PD3)
    ADC0_SSCTL3_R |= 0x06; // Set END0 and IE0 for the first (and only) sample
    ADC0_ACTSS_R |= (1U << 3); // Re-enable Sequencer 3
}

/**
 * @brief Performs a single ADC conversion and returns the 12-bit result.
 * @return The digital value from the ADC (0-4095).
 */
uint16_t ADC_Read(void) {
    ADC0_PSSI_R |= (1U << 3); // Start a conversion on Sequencer 3
    while ((ADC0_RIS_R & (1U << 3)) == 0) {
        // Wait for conversion to complete
    }
    uint16_t result = ADC0_SSFIFO3_R & 0xFFF; // Read 12-bit result from FIFO
    ADC0_ISC_R = (1U << 3); // Clear completion flag
    return result;
}

/**
 * @brief Prints a string of characters to the LCD.
 * @param lcd_string Pointer to the string to be displayed.
 */
void LCD_puts(char *lcd_string) {
    while (*lcd_string) {
        LCD_putc(*lcd_string++);
    }
}

/**
 * @brief Initializes the LCD controller into 4-bit mode.
 */
void LCD_Init(void) {
    // Delay for VDD to settle
    SysCtlDelay(SysCtlClockGet() / 300); // ~10ms

    // Sequence to enter 4-bit mode
    LCD_command(0x30);
    SysCtlDelay(SysCtlClockGet() / 3000); // ~1ms
    LCD_command(0x30);
    SysCtlDelay(SysCtlClockGet() / 3000); // ~1ms
    LCD_command(0x30);
    SysCtlDelay(SysCtlClockGet() / 3000); // ~1ms

    // Now set to 4-bit mode
    LCD_command(0x20);
    SysCtlDelay(SysCtlClockGet() / 3000);

    // Final configuration
    LCD_command(0x28); // Function Set: 4-bit, 2-line, 5x8 font
    SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x0C); // Display ON, Cursor OFF
    SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x06); // Entry Mode: Increment cursor, no shift
    SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x01); // Clear display
    SysCtlDelay(SysCtlClockGet() / 300); // This command takes longer
}

// Global variable used by LCD command/data functions
static uint8_t PP_BYTE = 0x00;

/**
 * @brief Sends a single character (data) to the LCD.
 * @param ascii The character to display.
 */
void LCD_putc(uint8_t ascii) {
    uint8_t num = ascii;

    // Preserve the user's custom bit-reversal logic
    num = ((num & 0x11) << 3) | ((num & 0x22) << 1) | ((num & 0x44) >> 1) | ((num & 0x88) >> 3);
    ascii = num;

    // --- Send Higher Nibble ---
    PP_BYTE = (PP_BYTE & 0xF0) | ((ascii >> 4) & 0x0F);
    PP_BYTE |= 0x80; // RS = 1 (Data)
    PP_BYTE &= ~0x40; // RW = 0 (Write)
    PP_BYTE |= 0x20; // EN = 1
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20; // EN = 0
    shift_out(PP_BYTE);
    SysCtlDelay(500);

    // --- Send Lower Nibble ---
    PP_BYTE = (PP_BYTE & 0xF0) | (ascii & 0x0F);
    PP_BYTE |= 0x80; // RS = 1
    PP_BYTE &= ~0x40; // RW = 0
    PP_BYTE |= 0x20; // EN = 1
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20; // EN = 0
    shift_out(PP_BYTE);
    SysCtlDelay(500);
}

/**
 * @brief Sends a command to the LCD controller.
 * @param command The command byte to send.
 */
void LCD_command(uint8_t command) {
    uint8_t num = command;

    // Preserve the user's custom bit-reversal logic
    num = ((num & 0x11) << 3) | ((num & 0x22) << 1) | ((num & 0x44) >> 1) | ((num & 0x88) >> 3);
    command = num;

    // --- Send Higher Nibble ---
    PP_BYTE = (PP_BYTE & 0xF0) | ((command >> 4) & 0x0F);
    PP_BYTE &= ~0x80; // RS = 0 (Command)
    PP_BYTE &= ~0x40; // RW = 0 (Write)
    PP_BYTE |= 0x20; // EN = 1
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20; // EN = 0
    shift_out(PP_BYTE);
    SysCtlDelay(500);

    // --- Send Lower Nibble ---
    PP_BYTE = (PP_BYTE & 0xF0) | (command & 0x0F);
    PP_BYTE &= ~0x80; // RS = 0
    PP_BYTE &= ~0x40; // RW = 0
    PP_BYTE |= 0x20; // EN = 1
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20; // EN = 0
    shift_out(PP_BYTE);
    SysCtlDelay(500);
}


/**
 * @brief Sends an 8-bit value serially to the shift register.
 * @brief This version is corrected to avoid clearing the entire GPIO port.
 * @param str The byte to be sent.
 */
void shift_out(uint8_t str) {
    // Set latch pin low to begin transmission
    GPIO_PORTA_DATA_R &= ~LATCH;

    // Send 8 bits, MSB first
    for (int j = 0; j < 8; j++) {
        // Set clock low
        GPIO_PORTE_DATA_R &= ~SCLK;

        // Set data pin based on the current bit (MSB)
        if (str & 0x80) {
            GPIO_PORTE_DATA_R |= SDAT;
        } else {
            GPIO_PORTE_DATA_R &= ~SDAT;
        }

        // Set clock high to shift the bit into the register
        GPIO_PORTE_DATA_R |= SCLK;

        // Shift to the next bit
        str <<= 1;
    }

    // Set latch pin high to move data from shift register to output pins
    GPIO_PORTA_DATA_R |= LATCH;
}