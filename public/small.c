#include <stdint.h>
#include <stdbool.h>
#include <stdio.h>
#include "inc/tm4c123gh6pm.h"
#include "driverlib/sysctl.h"

#define SDAT   (1U << 2)  // PE2
#define SCLK   (1U << 3)  // PE3
#define LATCH  (1U << 5)  // PA5

#define LCD_clear()  LCD_command(0x01)
#define LCD_origin() LCD_command(0x02)
#define LCD_row1()   LCD_command(0x80)
#define LCD_row2()   LCD_command(0xC0)

static uint8_t PP_BYTE = 0x00;

void shift_out(uint8_t byte) {
    GPIO_PORTA_DATA_R &= ~LATCH;
    for (int i = 0; i < 8; i++) {
        GPIO_PORTE_DATA_R &= ~SCLK;
        (byte & 0x80) ? (GPIO_PORTE_DATA_R |= SDAT) : (GPIO_PORTE_DATA_R &= ~SDAT);
        GPIO_PORTE_DATA_R |= SCLK;
        byte <<= 1;
    }
    GPIO_PORTA_DATA_R |= LATCH;
}

void LCD_command(uint8_t cmd) {
    cmd = ((cmd & 0x11) << 3) | ((cmd & 0x22) << 1) | ((cmd & 0x44) >> 1) | ((cmd & 0x88) >> 3);

    PP_BYTE = (PP_BYTE & 0xF0) | ((cmd >> 4) & 0x0F);
    PP_BYTE &= ~(0x80 | 0x40);
    PP_BYTE |= 0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);

    PP_BYTE = (PP_BYTE & 0xF0) | (cmd & 0x0F);
    PP_BYTE |= 0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
}

void LCD_putc(uint8_t ch) {
    ch = ((ch & 0x11) << 3) | ((ch & 0x22) << 1) | ((ch & 0x44) >> 1) | ((ch & 0x88) >> 3);

    PP_BYTE = (PP_BYTE & 0xF0) | ((ch >> 4) & 0x0F);
    PP_BYTE |= 0x80;
    PP_BYTE &= ~0x40;
    PP_BYTE |= 0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);

    PP_BYTE = (PP_BYTE & 0xF0) | (ch & 0x0F);
    PP_BYTE |= 0x80;
    PP_BYTE &= ~0x40;
    PP_BYTE |= 0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
    PP_BYTE &= ~0x20;
    shift_out(PP_BYTE);
    SysCtlDelay(500);
}

void LCD_puts(char *str) {
    while (*str) LCD_putc(*str++);
}

void LCD_Init(void) {
    SysCtlDelay(SysCtlClockGet() / 300);

    LCD_command(0x30); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x30); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x30); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x20); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x28); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x0C); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x06); SysCtlDelay(SysCtlClockGet() / 3000);
    LCD_command(0x01); SysCtlDelay(SysCtlClockGet() / 300);
}

void Port_Init(void) {
    SYSCTL_RCGCGPIO_R |= (1U << 0) | (1U << 3) | (1U << 4);

    GPIO_PORTD_AFSEL_R |= (1U << 3);
    GPIO_PORTD_DEN_R &= ~(1U << 3);
    GPIO_PORTD_AMSEL_R |= (1U << 3);

    GPIO_PORTE_DIR_R |= (SDAT | SCLK);
    GPIO_PORTE_DEN_R |= (SDAT | SCLK);

    GPIO_PORTA_DIR_R |= LATCH;
    GPIO_PORTA_DEN_R |= LATCH;
}

void ADC_Init(void) {
    SYSCTL_RCGCADC_R |= (1U << 0);
    while ((SYSCTL_PRADC_R & (1U << 0)) == 0);

    ADC0_ACTSS_R &= ~(1U << 3);
    ADC0_EMUX_R &= ~0xF000;
    ADC0_SSMUX3_R = 4;
    ADC0_SSCTL3_R |= 0x06;
    ADC0_ACTSS_R |= (1U << 3);
}

uint16_t ADC_Read(void) {
    ADC0_PSSI_R |= (1U << 3);
    while ((ADC0_RIS_R & (1U << 3)) == 0);
    uint16_t result = ADC0_SSFIFO3_R & 0xFFF;
    ADC0_ISC_R = (1U << 3);
    return result;
}

int main(void) {
    volatile uint16_t adc_result;
    volatile int millivolts;
    char buffer[17];

    SysCtlClockSet(SYSCTL_SYSDIV_4 | SYSCTL_USE_PLL | SYSCTL_XTAL_16MHZ | SYSCTL_OSC_MAIN);

    Port_Init();
    ADC_Init();
    LCD_Init();

    LCD_clear();
    LCD_row1();
    LCD_puts("Digital Voltmeter");

    while (1) {
        adc_result = ADC_Read();
        millivolts = (adc_result * 3300) / 4095;
        sprintf(buffer, "Voltage: %04d mV", millivolts);
        LCD_row2();
        LCD_puts(buffer);
        SysCtlDelay(SysCtlClockGet() / 6); // ~500ms delay
    }
}
